import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { PNG, imageHost, makeToken, startApi, validProfile } from "./helpers.js";
import Admin from "../models/Admin.js";
import Biodata from "../models/Biodata.js";
import ContactEnquiry from "../models/ContactEnquiry.js";
import ContactRequest from "../models/ContactRequest.js";
import Favourite from "../models/Favourite.js";
import ImageUpload from "../models/ImageUpload.js";
import PremiumMember from "../models/PremiumMember.js";
import SuccessStory from "../models/SuccessStory.js";
import User from "../models/User.js";
import { signAdminToken } from "../utils/adminAuth.js";
import { UNUSED_AFTER_MS } from "../utils/imageStore.js";
import { applyCleanup, planCleanup, restoreBackup, writeBackup } from "../utils/duplicateData.js";

// A tiny mail server: keeps what it receives, or refuses everything.
const mail = { inbox: [], refuse: false };
const smtp = net.createServer((socket) => {
  let buffer = "";
  let inData = false;
  socket.on("error", () => {});
  socket.write("220 test\r\n");
  socket.on("data", (chunk) => {
    buffer += chunk;
    for (let end; (end = buffer.indexOf(inData ? "\r\n.\r\n" : "\r\n")) >= 0; ) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + (inData ? 5 : 2));
      const command = line.slice(0, 4).toUpperCase();
      if (inData) { mail.inbox.push(line); inData = false; socket.write("250 ok\r\n"); }
      else if (command === "EHLO") socket.write("250-test\r\n250 AUTH PLAIN\r\n");
      else if (command === "AUTH") socket.write(mail.refuse ? "535 no\r\n" : "235 ok\r\n");
      else if (command === "DATA") { inData = true; socket.write("354 go\r\n"); }
      else if (command === "QUIT") socket.end("221 bye\r\n");
      else socket.write("250 ok\r\n");
    }
  });
});

let api, stop, mongoUri;
before(async () => {
  await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  ({ api, stop, mongoUri } = await startApi({
    smtp: {
      SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.address().port),
      SMTP_EMAIL: "noreply@test.com", SMTP_PASSWORD: "x", CONTACT_NOTIFY_EMAIL: "staff@test.com",
    },
  }));
  await api("GET", "/health");
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
});
after(async () => {
  await stop();
  smtp.close();
});
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
  Object.assign(imageHost, { uploads: [], online: new Set(), fail: false });
  Object.assign(mail, { inbox: [], refuse: false });
  process.env.IMGBB_API_KEY = "test-imgbb-key";
});

const member = async (email, user = {}) => {
  await User.create({ email, name: email, ...user });
  return makeToken(email);
};
const staff = async () => {
  const admin = await Admin.create({ username: "staff", passwordHash: "x", name: "Staff" });
  return signAdminToken(admin);
};
const upload = (token, { raw = PNG, type = "image/png", to = "/uploads" } = {}) =>
  api("POST", to, { token, raw, type });

describe("photo uploads", () => {
  test("need a member session, and never reveal the key or the delete link", async () => {
    assert.equal((await upload()).status, 401);
    assert.equal((await upload(makeToken("stranger@test.com"))).status, 403);
    assert.equal((await upload(await member("a@test.com"), { to: "/admin/uploads" })).status, 401);
    assert.equal(imageHost.uploads.length, 0);

    const res = await upload(makeToken("a@test.com"));
    assert.deepEqual([res.status, res.body], [201, { url: "https://i.ibb.co/test/1.png" }]);
    assert.equal(imageHost.uploads[0].key, "test-imgbb-key");
    assert.deepEqual(Buffer.from(await imageHost.uploads[0].file.arrayBuffer()), PNG);
    assert.equal((await ImageUpload.findOne().lean({})).owner, "a@test.com");
  });

  test("check the real content and size, whatever the request claims", async () => {
    const token = await member("a@test.com");
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
    for (const bad of [
      { raw: svg, type: "image/png" }, { raw: svg, type: "image/svg+xml" }, { raw: PNG, type: "text/html" },
      { raw: Buffer.from("GIF89a------------"), type: "image/jpeg" }, { raw: Buffer.alloc(0) },
    ]) assert.equal((await upload(token, bad)).status, 415);
    assert.equal((await upload(token, { raw: Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]) })).status, 413);
    assert.equal(imageHost.uploads.length, 0);
  });

  test("are limited per member", async () => {
    const a = await member("a@test.com");
    const b = await member("b@test.com");
    for (let i = 0; i < 30; i++) assert.equal((await upload(a)).status, 201);
    assert.equal((await upload(a)).status, 429);
    assert.equal((await upload(b)).status, 201);
  });

  test("report host and configuration problems without details", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    const token = await member("a@test.com");
    imageHost.fail = true;
    assert.equal((await upload(token)).status, 502);
    process.env.IMGBB_API_KEY = "";
    const res = await upload(token);
    assert.equal(res.status, 503);
    assert.doesNotMatch(res.text, /IMGBB/i);
    assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments)), /test-imgbb-key/);
    assert.equal(await ImageUpload.countDocuments(), 0);
  });

  test("only the uploader can attach a photo", async () => {
    const a = await member("a@test.com");
    const b = await member("b@test.com");
    const { url } = (await upload(a)).body;
    const body = validProfile({ images: [url] });
    assert.equal((await api("POST", "/add-biodata", { token: b, body })).status, 400);
    assert.equal((await api("POST", "/add-biodata", { token: b, body: validProfile({ images: ["https://evil.test/x.png"] }) })).status, 400);
    assert.equal((await api("POST", "/add-biodata", { token: a, body })).status, 201);
  });

  test("photos from before this change keep working, and can be kept, reordered or removed", async () => {
    const token = await member("a@test.com");
    const old = ["https://i.ibb.co/old/1.jpg", "https://i.ibb.co/old/2.jpg"];
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1, images: old, profileImage: old[0] });
    const save = (images) => api("PATCH", "/update-biodata/a@test.com", { token, body: validProfile({ images }) });

    const { url } = (await upload(token)).body;
    const res = await save([url, old[1]]);
    assert.deepEqual([res.status, res.body.data.images], [200, [url, old[1]]]);
    assert.equal((await save([old[0]])).status, 400); // gone from the profile, so no longer theirs to add
  });

  test("a photo can be deleted only once unused, by staff, after the host confirms", async () => {
    const token = await member("a@test.com");
    const admin = await staff();
    const first = (await upload(token)).body.url;
    const second = (await upload(token)).body.url;
    await api("POST", "/add-biodata", { token, body: validProfile({ images: [first, second] }) });
    const list = async () => (await api("GET", "/admin/unused-images", { token: admin })).body.images;

    assert.equal((await api("GET", "/admin/unused-images", { token })).status, 401);
    await ImageUpload.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 2 * UNUSED_AFTER_MS) } });
    assert.deepEqual(await list(), []); // both are on the profile
    const used = await ImageUpload.findOne({ url: first });
    assert.equal((await api("PATCH", `/admin/unused-images/${used._id}/deleted`, { token: admin })).status, 409);

    await api("PATCH", "/update-biodata/a@test.com", { token, body: validProfile({ images: [second] }) });
    const [unused, ...rest] = await list();
    assert.deepEqual([unused.url, unused.deleteUrl, rest.length], [first, "https://ibb.co/test1/secret1", 0]);

    const confirm = () => api("PATCH", `/admin/unused-images/${unused._id}/deleted`, { token: admin });
    assert.equal((await confirm()).status, 409); // still online
    imageHost.online.delete(first);
    assert.deepEqual((await confirm()).body, { success: true, verified: true });
    assert.deepEqual(await list(), []);
    assert.equal((await Biodata.findOne().lean()).images[0], second);
  });

  test("a fresh upload and a photo shared with another record are never offered for deletion", async () => {
    const token = await member("a@test.com");
    const admin = await staff();
    await upload(token); // still in an unsaved form
    const shared = "https://i.ibb.co/old/shared.jpg";
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1, images: [shared], profileImage: shared });
    await SuccessStory.create({ title: "Old", coupleImage: shared });
    const { url } = (await upload(token)).body;
    await api("PATCH", "/update-biodata/a@test.com", { token, body: validProfile({ images: [url] }) });
    assert.equal((await api("GET", "/admin/unused-images", { token: admin })).body.total, 0);

    await SuccessStory.deleteMany({});
    const [legacy] = (await api("GET", "/admin/unused-images", { token: admin })).body.images;
    assert.deepEqual([legacy.url, legacy.legacy, legacy.deleteUrl], [shared, true, ""]);
  });
});

describe("success story moderation", () => {
  const submit = async (token) => {
    const { url } = (await upload(token)).body;
    return api("POST", "/success-story", {
      token,
      body: { partnerId: 2, title: "T", story: "S", rating: 5, coupleImage: url, marriageDate: "2024-01-01", status: "approved" },
    });
  };

  test("new stories stay hidden until an admin approves; older ones stay public", async () => {
    await SuccessStory.collection.insertOne({ title: "Before moderation", selfId: 8, partnerId: 9 });
    const token = await member("a@test.com");
    const boss = await member("boss@test.com", { role: "admin" });
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1 });

    const { body: story, status } = await submit(token);
    assert.deepEqual([status, story.status], [201, "pending"]);
    const titles = async () => (await api("GET", "/success-story")).body.map((s) => s.title);
    const path = `/success-story/${story._id}`;
    assert.deepEqual(await titles(), ["Before moderation"]);
    assert.equal((await api("GET", path)).status, 404);
    assert.equal((await submit(token)).status, 409); // one at a time

    for (const [who, expected] of [[undefined, 401], [token, 403]]) {
      assert.equal((await api("PATCH", `${path}/status`, { token: who, body: { status: "approved" } })).status, expected);
      assert.equal((await api("GET", "/manage-success-stories", { token: who })).status, expected);
    }
    assert.equal((await api("PATCH", `${path}/status`, { token: boss, body: { status: "x" } })).status, 400);

    const queue = (await api("GET", "/manage-success-stories?status=pending", { token: boss })).body;
    assert.deepEqual([queue.length, queue[0].selfName], [1, "Test Member"]);
    assert.equal((await api("PATCH", `${path}/status`, { token: boss, body: { status: "approved" } })).status, 200);
    assert.deepEqual((await titles()).sort(), ["Before moderation", "T"]);
    assert.equal("reviewedBy" in (await api("GET", path)).body, false);

    await api("PATCH", `${path}/status`, { token: boss, body: { status: "rejected" } });
    assert.deepEqual(await titles(), ["Before moderation"]);
  });
});

describe("sessions and roles", () => {
  test("a Firebase account cannot take over a record that belongs to another one", async () => {
    const original = await member("boss@test.com", { role: "admin" });
    assert.equal((await api("GET", "/users", { token: original })).status, 200); // ties the record to this account

    const impostor = makeToken("boss@test.com", { options: { subject: "another-uid" } });
    for (const path of ["/users", "/authusers?email=boss@test.com", "/myfevorites"]) {
      assert.equal((await api("GET", path, { token: impostor })).status, 403, path);
    }
    assert.equal((await api("POST", "/users", { token: impostor, body: {} })).status, 403);
    assert.equal((await api("GET", "/users", { token: original })).status, 200);

    const proven = makeToken("boss@test.com", { options: { subject: "another-uid" }, claims: { email_verified: true } });
    assert.equal((await api("GET", "/users", { token: proven })).status, 200);
    assert.doesNotMatch((await api("GET", "/authusers?email=boss@test.com", { token: proven })).text, /another-uid/);
  });

  test("a role claimed in the token or request is ignored, and a revoked role stops at once", async () => {
    const token = await member("a@test.com");
    const boastful = makeToken("a@test.com", { claims: { role: "admin", admin: true } });
    assert.equal((await api("GET", "/users?role=admin", { token: boastful })).status, 403);
    await User.updateOne({ email: "a@test.com" }, { role: "admin" });
    assert.equal((await api("GET", "/users", { token })).status, 200);
    await User.updateOne({ email: "a@test.com" }, { role: "user" });
    assert.equal((await api("GET", "/users", { token })).status, 403);
  });

  test("admin sessions end with the password, the account, or a wrong signature", async () => {
    const admin = await Admin.create({ username: "staff", passwordHash: await bcrypt.hash("old password 1", 4), name: "S" });
    const login = (password) => api("POST", "/admin/auth/login", { body: { username: "staff", password } });
    const me = (token) => api("GET", "/admin/auth/me", { token });
    const old = jwt.sign({ sub: admin.id, role: "admin", iat: Math.floor(Date.now() / 1000) - 60 }, "test-secret");
    assert.equal((await me(old)).status, 200);
    assert.equal((await me(jwt.sign({ sub: admin.id }, "other-secret"))).status, 401);

    const run = await runScript("createAdmin.js", ["staff"], { ADMIN_PASSWORD: "new password 22" });
    assert.equal(run.code, 0, run.output);
    assert.doesNotMatch(run.output, /new password/);
    assert.match((await Admin.findOne().lean()).passwordHash, /^\$2[aby]\$12\$/);

    assert.equal((await me(old)).status, 401);
    assert.equal((await login("old password 1")).status, 401);
    const { body } = await login("new password 22");
    assert.equal((await me(body.token)).status, 200);
    await Admin.deleteMany({});
    assert.equal((await me(body.token)).status, 401);
  });

  test("the admin script refuses weak passwords and passwords on the command line", async () => {
    assert.equal((await runScript("createAdmin.js", ["staff"], { ADMIN_PASSWORD: "short" })).code, 1);
    const leaked = await runScript("createAdmin.js", ["staff", "my secret password"], {});
    assert.equal(leaked.code, 1);
    assert.doesNotMatch(leaked.output, /my secret/);
    assert.equal(await Admin.countDocuments(), 0);
  });

  test("the site admin script revokes a role", async () => {
    await member("boss@test.com", { role: "admin" });
    assert.equal((await runScript("siteAdmins.js", ["--revoke", "Boss@test.com"])).code, 0);
    assert.equal((await User.findOne().lean()).role, "user");
  });
});

function runScript(name, args = [], env = {}) {
  return new Promise((resolve) => {
    const script = path.join(import.meta.dirname, "..", "scripts", name);
    execFile(process.execPath, [script, ...args], { env: { ...process.env, MONGODB_URI: mongoUri, ADMIN_PASSWORD: "", ...env } },
      (error, stdout, stderr) => resolve({ code: error ? error.code : 0, output: stdout + stderr }));
  });
}

describe("enquiry notifications", () => {
  const enquiry = { name: "Anu", email: "anu@test.com", message: "Hello, I need some help." };

  test("are delivered to the configured address", async () => {
    assert.equal((await api("POST", "/contact-enquiries", { body: enquiry })).status, 201);
    assert.equal(mail.inbox.length, 1);
    assert.match(mail.inbox[0], /To: staff@test\.com/);
    assert.match(mail.inbox[0], /Reply-To: Anu <anu@test\.com>/);
    assert.match(mail.inbox[0], /I need some help/);
  });

  test("a mail failure neither loses the enquiry nor logs personal data", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    mail.refuse = true;
    assert.equal((await api("POST", "/contact-enquiries", { body: enquiry })).status, 201);
    assert.equal(await ContactEnquiry.countDocuments(), 1);
    assert.equal(log.mock.callCount(), 1);
    assert.doesNotMatch(JSON.stringify(log.mock.calls[0].arguments), /anu|help/i);
    assert.equal((await api("POST", "/contact-enquiries", { body: enquiry })).status, 409);
    assert.equal(await ContactEnquiry.countDocuments(), 1);
  });
});

describe("duplicated personal data", () => {
  test("new premium, favourite and contact records only hold references", async () => {
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1 });
    await Biodata.create({ ...validProfile({ name: "Other" }), email: "b@test.com", bioId: 2 });
    const token = await member("a@test.com", { isPremium: true });
    await api("POST", "/all-premium-members", { token });
    await api("POST", "/addfevorites", { token, body: { bioId: 2 } });
    await api("POST", "/contact-requests", { token, body: { biodataId: 2 } });
    assert.deepEqual((await planCleanup(mongoose.connection.db)).map((p) => p.safe.length), [0, 0, 0]);

    const favourite = async () => (await api("GET", "/myfevorites", { token })).body[0];
    assert.equal((await favourite()).name, "Other");
    await Biodata.updateOne({ bioId: 2 }, { status: "archived" });
    assert.deepEqual([(await favourite()).available, (await favourite()).name], [false, undefined]);
  });

  test("the cleanup backs up, removes only copies, and can be undone", async () => {
    const { db } = mongoose.connection;
    const copy = { name: "Copy", mobile: "123", dob: "1990-01-01", email: "a@test.com" };
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1 });
    await PremiumMember.collection.insertMany([
      { bioId: 1, planType: "Gold", ...copy },
      { bioId: 77, planType: "Gold", ...copy }, // its biodata is gone: the only copy left
      { planType: "Gold", ...copy }, // cannot be linked
    ]);
    await Favourite.collection.insertOne({ bioId: 1, Authemail: "x@test.com", name: "Copy", occupation: "Doctor" });
    await ContactRequest.collection.insertOne({ biodataId: 5, requestBioId: 1, requestName: "Copy", requestMobile: "123" });
    const snapshot = () => Promise.all(["premiummembers", "favourites", "contactrequests", "biodatas"].map((c) => db.collection(c).find().toArray()));
    const original = await snapshot();

    const plan = await planCleanup(db);
    assert.deepEqual(plan.map((p) => [p.safe.length, p.skipped.length]), [[1, 2], [1, 0], [1, 0]]);
    assert.deepEqual(await snapshot(), original); // planning changes nothing

    const file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "kmm-")), "backup.json");
    await writeBackup(file, plan);
    await assert.rejects(writeBackup(file, plan)); // never overwritten
    assert.deepEqual(await applyCleanup(db, plan), { premiummembers: 1, favourites: 1, contactrequests: 1 });

    const [premium, favourites, requests, biodatas] = await snapshot();
    assert.deepEqual(Object.keys(premium[0]).sort(), ["_id", "bioId", "planType"]);
    assert.deepEqual(premium.slice(1), original[0].slice(1));
    assert.deepEqual(Object.keys(favourites[0]).sort(), ["Authemail", "_id", "bioId"]);
    assert.equal("requestMobile" in requests[0], false);
    assert.equal(requests[0].requestName, "Copy");
    assert.deepEqual(biodatas, original[3]);

    await restoreBackup(db, file);
    assert.deepEqual(await snapshot(), original);
    await fs.writeFile(file, (await fs.readFile(file, "utf8")).replace("Copy", "C0py"));
    await assert.rejects(restoreBackup(db, file), /damaged/);
    await fs.rm(path.dirname(file), { recursive: true });
  });

  test("the script only reports by default and refuses a backup inside the project", async () => {
    await Biodata.create({ ...validProfile(), email: "a@test.com", bioId: 1 });
    await PremiumMember.collection.insertOne({ bioId: 1, mobile: "123" });
    const dry = await runScript("removeDuplicatePersonalData.js");
    assert.equal(dry.code, 0, dry.output);
    assert.match(dry.output, /premiummembers: 1 of 1/);
    const inside = path.join(import.meta.dirname, "backup.json");
    assert.equal((await runScript("removeDuplicatePersonalData.js", ["--apply", inside])).code, 1);
    assert.equal((await PremiumMember.collection.findOne()).mobile, "123");
  });
});
