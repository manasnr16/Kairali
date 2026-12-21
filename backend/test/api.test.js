import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { firebasePasswords, makeToken, startApi, validProfile, yearsAgo } from "./helpers.js";
import Admin from "../models/Admin.js";
import Biodata from "../models/Biodata.js";
import ContactEnquiry from "../models/ContactEnquiry.js";
import ContactRequest from "../models/ContactRequest.js";
import ImageUpload from "../models/ImageUpload.js";
import Otp from "../models/Otp.js";
import PremiumMember from "../models/PremiumMember.js";
import User from "../models/User.js";
import { signAdminToken } from "../utils/adminAuth.js";
import { computeAge } from "../utils/profileData.js";

let api, stop;
before(async () => {
  ({ api, stop } = await startApi());
  await api("GET", "/health"); // opens the database connection
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
});
after(() => stop());
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
});

const member = async (email, user = {}) => {
  await User.create({ email, name: email, ...user });
  return makeToken(email);
};
const profile = (bioId, overrides = {}) =>
  Biodata.create({ ...validProfile(), email: `p${bioId}@test.com`, bioId, age: 30, ...overrides });

// Records photos as uploaded by this member (or by staff).
const uploaded = (urls, owner) =>
  ImageUpload.create(urls.map((url) => ({ url, owner: owner || "staff", ownerType: owner ? "member" : "admin" })));

describe("contact enquiries", () => {
  const enquiry = { name: "Anu", email: "Anu@Test.com", message: "Hello, I need some help." };

  test("stores a valid enquiry", async () => {
    const res = await api("POST", "/contact-enquiries", { body: enquiry });
    assert.equal(res.status, 201);
    const saved = await ContactEnquiry.findOne().lean();
    assert.equal(saved.email, "anu@test.com");
    assert.equal(saved.message, enquiry.message);
    assert.equal(saved.status, "new");
  });

  test("rejects missing, blank, malformed and oversized fields", async () => {
    for (const [field, value] of [
      ["name", undefined], ["name", "   "], ["email", "nope"], ["email", { $ne: null }],
      ["message", "short"], ["message", "x".repeat(2001)],
    ]) {
      const res = await api("POST", "/contact-enquiries", { body: { ...enquiry, [field]: value } });
      assert.equal(res.status, 400, `${field}=${JSON.stringify(value)?.slice(0, 20)}`);
      assert.ok(res.body.errors[field]);
    }
    assert.equal(await ContactEnquiry.countDocuments(), 0);
  });

  test("simultaneous duplicate submissions are stored once", async () => {
    const results = await Promise.all([1, 2, 3].map(() => api("POST", "/contact-enquiries", { body: enquiry })));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
    assert.equal(await ContactEnquiry.countDocuments(), 1);
  });

  test("rate limits a single client", async () => {
    let last;
    for (let i = 0; i < 11; i++) {
      last = await api("POST", "/contact-enquiries", { body: { ...enquiry, message: `Message number ${i}` } });
    }
    assert.equal(last.status, 429);
    assert.equal(await ContactEnquiry.countDocuments(), 10);
  });

  test("a storage failure is a 500 that reveals nothing internal", async (t) => {
    t.mock.method(console, "error", () => {});
    t.mock.method(ContactEnquiry, "create", async () => {
      throw new Error("E_SECRET_HOST mongodb://user:pw@host");
    });
    const res = await api("POST", "/contact-enquiries", { body: enquiry });
    assert.equal(res.status, 500);
    assert.doesNotMatch(res.text, /SECRET|mongodb/);
  });

  test("staff can list and close enquiries; the public cannot", async () => {
    await api("POST", "/contact-enquiries", { body: enquiry });
    assert.equal((await api("GET", "/admin/enquiries")).status, 401);

    const admin = await Admin.create({ username: "a", passwordHash: "x", name: "A" });
    const token = signAdminToken(admin);
    const list = await api("GET", "/admin/enquiries", { token });
    assert.equal(list.body.total, 1);
    assert.equal(list.body.enquiries[0].dedupeKey, undefined);
    const id = list.body.enquiries[0]._id;
    assert.equal((await api("PATCH", `/admin/enquiries/${id}/status`, { token, body: { status: "handled" } })).status, 200);
    assert.equal((await api("GET", "/admin/enquiries?status=new", { token })).body.total, 0);
  });
});

describe("public listing", () => {
  const ids = async (query) => {
    const res = await api("GET", `/biodatas?${new URLSearchParams(query)}`);
    assert.equal(res.status, 200, res.text);
    return res.body.biodatas.map((b) => b.bioId);
  };

  test("never exposes contact details, date of birth or parents' names", async () => {
    await profile(1);
    await PremiumMember.create({ bioId: 1, email: "p1@test.com", mobile: "1", dob: "1995-05-05" });
    for (const card of [
      (await api("GET", "/biodatas")).body.biodatas[0],
      (await api("GET", "/all-premium-members")).body[0],
    ]) {
      assert.equal(card.maritalStatus, "Divorced");
      assert.equal(card.age, computeAge("1995-05-05"));
      for (const key of ["email", "mobile", "dob", "fatherName", "motherName", "status"]) {
        assert.equal(key in card, false, key);
      }
    }
  });

  test("hides moderated profiles, including premium ones", async () => {
    await profile(1, { status: "blacklisted" });
    await profile(2, { status: "draft" });
    await PremiumMember.create({ bioId: 1 });
    assert.deepEqual(await ids({}), []);
    assert.deepEqual((await api("GET", "/all-premium-members")).body, []);
  });

  test("filters by age from the date of birth, not the stale stored age", async () => {
    await profile(1, { dob: yearsAgo(26), age: 20 }); // 26th birthday is today
    await profile(2, { dob: yearsAgo(26, 1), age: 40 }); // turns 26 tomorrow
    await profile(3, { dob: yearsAgo(36, 1), age: 99 }); // still 35
    await profile(4, { dob: yearsAgo(36), age: 30 }); // just turned 36
    await profile(5, { dob: "", age: 30 }); // legacy: only the stored age
    await profile(6, { dob: undefined, age: undefined });
    assert.deepEqual(await ids({ minAge: 26, maxAge: 35 }), [1, 3, 5]);
    assert.deepEqual(await ids({ minAge: 36 }), [4]);
    assert.deepEqual(await ids({}), [1, 2, 3, 4, 5, 6]);
  });

  test("location filters work alone, combined, and on legacy records", async () => {
    const none = { currentCountry: undefined, currentState: undefined, currentDistrict: undefined, currentCity: undefined };
    await profile(1, { presentDivision: "Ernakulam" });
    await profile(2, { ...none, presentDivision: "Ernakulam" });
    await profile(3, { currentState: "Karnataka", currentDistrict: "", currentCity: " bengaluru ", presentDivision: "Bengaluru, Karnataka, India" });
    await profile(4, { ...none, presentDivision: "Dubai, Dubai, United Arab Emirates" });
    await profile(5, { currentCountry: "Qatar", currentState: "Doha", currentDistrict: "", currentCity: "", presentDivision: "Doha, Qatar" });
    await profile(6, { ...none, presentDivision: undefined });

    assert.deepEqual(await ids({ country: "india" }), [1, 2, 3]);
    assert.deepEqual(await ids({ country: "  United   Arab Emirates " }), [4]);
    assert.deepEqual(await ids({ state: "Kerala" }), [1, 2]);
    assert.deepEqual(await ids({ state: "Karnataka" }), [3]);
    assert.deepEqual(await ids({ district: "ERNAKULAM" }), [1, 2]);
    assert.deepEqual(await ids({ city: "Bengaluru" }), [3]);
    assert.deepEqual(await ids({ city: "Kochi" }), [1]);
    assert.deepEqual(await ids({ region: "kerala" }), [1, 2]);
    assert.deepEqual(await ids({ region: "india" }), [1, 2, 3]);
    assert.deepEqual(await ids({ region: "global" }), [4, 5]);
    assert.deepEqual(await ids({ country: "India", state: "Kerala", district: "Ernakulam", city: "Kochi" }), [1]);
    assert.deepEqual(await ids({ country: "Qatar", state: "Kerala" }), []);

    const locations = (await api("GET", "/biodatas/locations")).body;
    for (const l of locations) {
      for (const [field, value] of Object.entries(l)) {
        if (value) assert.ok((await ids({ [field]: value })).length, `${field}=${value} must match a profile`);
      }
    }
    assert.ok(locations.some((l) => l.country === "United Arab Emirates" && l.city === "Dubai"));
  });

  test("applies every criterion at once and treats input literally", async () => {
    await profile(1, { religion: "Hindu", dob: yearsAgo(30) });
    await profile(2, { religion: "Christian", dob: yearsAgo(30) });
    await profile(3, { religion: "Hindu", dob: yearsAgo(50) });
    await profile(4, { religion: "Hindu", dob: yearsAgo(30), biodataType: "Male" });
    const all = { biodataType: "Female", minAge: 26, maxAge: 35, religion: "hindu", region: "kerala" };
    assert.deepEqual(await ids(all), [1]);
    assert.deepEqual(await ids({ religion: ".*" }), []);
  });

  test("rejects invalid criteria", async () => {
    for (const q of ["minAge=40&maxAge=30", "minAge=abc", "minAge=5", "region=mars", "biodataType=x"]) {
      assert.equal((await api("GET", `/biodatas?${q}`)).status, 400, q);
    }
  });

  test("paginates and clamps out-of-range pages", async () => {
    for (let i = 1; i <= 14; i++) await profile(i);
    const second = (await api("GET", "/biodatas?page=2")).body;
    assert.deepEqual([second.biodatas.length, second.total, second.totalPages], [2, 14, 2]);
    assert.equal((await api("GET", "/biodatas?page=99")).body.page, 2);
    assert.equal((await api("GET", "/biodatas?limit=1000")).body.biodatas.length, 14);
  });
});

describe("authentication", () => {
  test("every private route rejects anonymous callers", async () => {
    for (const [method, path] of [
      ["GET", "/authusers?email=a@test.com"], ["GET", "/users"], ["GET", "/requestedpremiumuser"],
      ["POST", "/users"], ["PATCH", "/make-admin/a@test.com"], ["PATCH", "/make-premium/a@test.com"],
      ["PATCH", "/update-user-name/a@test.com"], ["PATCH", "/biodata/request-premium/a@test.com"],
      ["GET", "/biodata?email=a@test.com"], ["GET", "/biodatabyid/1"], ["POST", "/add-biodata"],
      ["PATCH", "/update-biodata/a@test.com"], ["GET", "/all-contact-request"], ["GET", "/my-contact-requests"],
      ["POST", "/contact-requests"], ["PATCH", "/approve-contact/1"], ["DELETE", "/all-contact-request/1"],
      ["GET", "/myfevorites"], ["POST", "/addfevorites"], ["DELETE", "/deletefevorite/1"],
      ["POST", "/all-premium-members"], ["POST", "/success-story"], ["PATCH", "/users/phone"],
    ]) {
      const body = method === "GET" ? undefined : {};
      assert.equal((await api(method, path, { body })).status, 401, `${method} ${path}`);
    }
  });

  test("rejects forged, expired and foreign tokens", async () => {
    const email = "a@test.com";
    await member(email);
    const other = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    const unsigned = [{ alg: "none", kid: "test-key" }, { email, sub: "x" }, ""]
      .map((p) => (p ? Buffer.from(JSON.stringify(p)).toString("base64url") : "")).join(".");
    for (const token of [
      "garbage", unsigned,
      makeToken(email, { key: other.privateKey }),
      makeToken(email, { options: { expiresIn: -10 } }),
      makeToken(email, { options: { audience: "another-project" } }),
      makeToken(email, { options: { keyid: "constructor" } }),
    ]) {
      assert.equal((await api("GET", "/myfevorites", { token })).status, 401);
    }
    assert.equal((await api("GET", "/myfevorites", { token: makeToken(email) })).status, 200);
  });

  test("members cannot use admin routes or reach another account", async () => {
    const token = await member("a@test.com");
    await member("b@test.com");
    for (const [method, path] of [
      ["GET", "/users"], ["GET", "/all-contact-request"], ["PATCH", "/make-admin/a@test.com"],
      ["PATCH", "/make-premium/a@test.com"], ["GET", "/biodata?email=b@test.com"],
      ["GET", "/authusers?email=b@test.com"], ["PATCH", "/update-biodata/b@test.com"],
      ["PATCH", "/update-user-name/b@test.com"],
    ]) {
      const body = method === "GET" ? undefined : {};
      assert.equal((await api(method, path, { token, body })).status, 403, `${method} ${path}`);
    }
    const admin = await member("admin@test.com", { role: "admin" });
    assert.equal((await api("GET", "/users", { token: admin })).body.users.length, 3);
  });
});

describe("registration", () => {
  const email = "new@test.com";

  test("requires a verified OTP and ignores client-sent privileges", async () => {
    const token = makeToken(email);
    const body = { name: "New", email: "victim@test.com", role: "admin", isPremium: true, authProvider: "google" };
    assert.equal((await api("POST", "/users", { token, body })).status, 403);

    const otpHash = crypto.createHash("sha256").update("123456").digest("hex");
    await Otp.create({ email, otpHash, expiresAt: new Date(Date.now() + 60000) });
    assert.equal((await api("POST", "/otp/verify", { body: { email, otp: "000000" } })).status, 400);
    assert.equal((await api("POST", "/otp/verify", { body: { email: "New@Test.com", otp: "123456" } })).status, 200);

    const res = await api("POST", "/users", { token, body });
    assert.equal(res.status, 201);
    assert.deepEqual([res.body.email, res.body.role, res.body.isPremium], [email, "user", false]);
    assert.equal((await api("POST", "/users", { token, body })).body._id, res.body._id);
    assert.equal((await api("POST", "/otp/send", { body: { email: "NEW@test.com" } })).status, 409);
  });

  test("saves the mobile number, one account per number", async () => {
    const token = makeToken(email, { claims: { email_verified: true } });
    assert.equal((await api("POST", "/users", { token, body: { name: "P", phone: "12345" } })).status, 400);
    const created = await api("POST", "/users", { token, body: { name: "P", phone: "98765 43210" } });
    assert.deepEqual([created.status, created.body.phone], [201, "+919876543210"]);

    const other = makeToken("other@test.com", { claims: { email_verified: true } });
    const taken = await api("POST", "/users", { token: other, body: { name: "O", phone: "+91 98765-43210" } });
    assert.equal(taken.status, 409);
    assert.equal((await api("POST", "/otp/send", { body: { email: "other@test.com", phone: "9876543210" } })).status, 409);
    assert.equal(await User.exists({ email: "other@test.com" }), null);
  });

  test("members can add or change their number", async () => {
    const token = await member(email);
    await member("b@test.com", { phone: "+919999999999" });
    assert.equal((await api("PATCH", "/users/phone", { token, body: { phone: "9999999999" } })).status, 409);
    assert.equal((await api("PATCH", "/users/phone", { token, body: { phone: "abc" } })).status, 400);
    const res = await api("PATCH", "/users/phone", { token, body: { phone: "+971 50 123 4567" } });
    assert.deepEqual([res.status, res.body.phone], [200, "+971501234567"]);
    assert.equal((await User.findOne({ email })).phone, "+971501234567");
  });

  test("mobile login reveals the email only with the right password", async () => {
    await member(email, { phone: "+919876543210" });
    firebasePasswords.set(email, "secret1");
    const login = (body) => api("POST", "/mobile-login", { body });

    const wrong = await login({ phone: "9876543210", password: "nope" });
    const unknown = await login({ phone: "9123456789", password: "secret1" });
    assert.deepEqual([wrong.status, unknown.status], [401, 401]);
    assert.equal(wrong.text, unknown.text); // nothing tells which numbers exist
    assert.doesNotMatch(wrong.text, /new@test/);

    const ok = await login({ phone: "098765 43210", password: "secret1" });
    assert.deepEqual([ok.status, ok.body], [200, { email }]);
  });

  test("accepts an address the provider has verified (Google)", async () => {
    const token = makeToken(email, { claims: { email_verified: true } });
    assert.equal((await api("POST", "/users", { token, body: { name: "G" } })).status, 201);
  });

  test("expired codes and too many attempts are refused", async () => {
    const otpHash = crypto.createHash("sha256").update("123456").digest("hex");
    await Otp.create({ email, otpHash, expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await api("POST", "/otp/verify", { body: { email, otp: "123456" } })).status, 410);
    await Otp.deleteMany({});
    await Otp.create({ email, otpHash, attempts: 5, expiresAt: new Date(Date.now() + 60000) });
    assert.equal((await api("POST", "/otp/verify", { body: { email, otp: "123456" } })).status, 429);
    assert.equal((await api("POST", "/otp/verify", { body: { email: { $ne: null }, otp: "123456" } })).status, 400);
  });

  test("an email failure does not reveal configuration", async (t) => {
    t.mock.method(console, "error", () => {});
    const res = await api("POST", "/otp/send", { body: { email } });
    assert.equal(res.status, 502);
    assert.doesNotMatch(res.text, /SMTP|env/);
  });

  test("recognises an account stored with mixed-case email", async () => {
    await User.collection.insertOne({ email: "Old@Test.com", name: "Old", role: "user" });
    const token = makeToken("old@test.com");
    assert.equal((await api("GET", "/authusers?email=old@test.com", { token })).body.name, "Old");
  });
});

describe("member biodata", () => {
  const email = "a@test.com";

  test("create saves all five photos and cannot set protected fields", async () => {
    const token = await member(email);
    const images = [1, 2, 3, 4, 5].map((n) => `https://img.test/${n}.jpg`);
    await uploaded(images, email);
    const body = { ...validProfile({ images }), email: "x@test.com", status: "draft", bioId: 99 };
    const res = await api("POST", "/add-biodata", { token, body });
    assert.equal(res.status, 201, res.text);

    const own = (await api("GET", `/biodata?email=${email}`, { token })).body.data;
    assert.deepEqual(own.images, images);
    assert.deepEqual([own.profileImage, own.email, own.status, own.bioId], [images[0], email, "active", 1]);
    assert.equal(own.dob, "1995-05-05"); // the owner still sees it
    assert.equal((await api("POST", "/add-biodata", { token, body })).status, 409);
  });

  test("bioId does not collide after a deletion", async () => {
    await profile(1);
    await profile(7);
    const token = await member(email);
    await uploaded(validProfile().images, email);
    const res = await api("POST", "/add-biodata", { token, body: validProfile() });
    assert.equal(res.body.data.bioId, 8);
  });

  test("edit persists removed photos and cannot undo moderation", async () => {
    const token = await member(email);
    await profile(1, { email, status: "blacklisted", images: ["https://img.test/1.jpg", "https://img.test/2.jpg"], annualIncome: 5, incomeCurrency: "INR" });
    const res = await api("PATCH", `/update-biodata/${email}`, {
      token,
      body: validProfile({ images: ["https://img.test/2.jpg"], status: "active", bioId: 2, annualIncome: "" }),
    });
    assert.equal(res.status, 200, res.text);
    const saved = await Biodata.findOne({ email }).lean();
    assert.deepEqual(saved.images, ["https://img.test/2.jpg"]);
    assert.deepEqual([saved.status, saved.bioId, saved.annualIncome], ["blacklisted", 1, null]);
  });

  test("rejects invalid profiles", async () => {
    const token = await member(email);
    for (const bad of [
      { name: "" }, { dob: yearsAgo(17) }, { dob: "2999-01-01" }, { images: [] },
      { images: ["http://x.test/a.jpg"] }, { images: Array(6).fill(0).map((_, i) => `https://x.test/${i}`) },
      { images: ["https://x.test/a", "https://x.test/a"] }, { preferredAgeMin: 40, preferredAgeMax: 30 },
    ]) {
      const res = await api("POST", "/add-biodata", { token, body: validProfile(bad) });
      assert.equal(res.status, 400, JSON.stringify(bad));
    }
  });
});

describe("profile details and contact requests", () => {
  test("contact details appear only once entitled; DOB never does", async () => {
    await profile(1, { mobile: "+911111111111" });
    const token = await member("a@test.com");
    const view = async (t = token) => (await api("GET", "/biodatabyid/1", { token: t })).body;

    let detail = await view();
    assert.equal(detail.contactVisible, false);
    assert.equal("mobile" in detail || "email" in detail || "dob" in detail, false);

    // Needs a biodata of one's own first.
    assert.equal((await api("POST", "/contact-requests", { token, body: { biodataId: 1 } })).status, 400);
    await profile(2, { email: "a@test.com" });
    const spoof = { biodataId: "1", requestEmail: "z@test.com", status: "approved" };
    const created = await api("POST", "/contact-requests", { token, body: spoof });
    assert.equal(created.status, 201);
    assert.deepEqual([created.body.requestEmail, created.body.status], ["a@test.com", "pending"]);
    assert.equal((await api("POST", "/contact-requests", { token, body: { biodataId: 1 } })).status, 409);
    assert.equal((await api("POST", "/contact-requests", { token, body: { biodataId: 2 } })).status, 400);
    assert.equal((await api("POST", "/contact-requests", { token, body: { biodataId: 55 } })).status, 404);

    let mine = (await api("GET", "/my-contact-requests", { token })).body;
    assert.deepEqual([mine[0].biodataId, mine[0].contact], [1, null]);

    const admin = await member("admin@test.com", { role: "admin" });
    await api("PATCH", `/approve-contact/${created.body._id}`, { token: admin });
    mine = (await api("GET", "/my-contact-requests", { token })).body;
    assert.deepEqual(mine[0].contact, { mobile: "+911111111111", email: "p1@test.com" });
    detail = await view();
    assert.deepEqual([detail.mobile, "dob" in detail], ["+911111111111", false]);

    const premium = await member("rich@test.com", { isPremium: true });
    assert.equal((await view(premium)).email, "p1@test.com");
    const stranger = await member("s@test.com");
    assert.equal("email" in (await view(stranger)), false);
  });

  test("only the requester can withdraw a request", async () => {
    const request = await ContactRequest.create({ biodataId: 1, requestEmail: "a@test.com" });
    const token = await member("a@test.com");
    const stranger = await member("b@test.com");
    const path = `/all-contact-request/${request._id}`;
    assert.equal((await api("DELETE", path, { token: stranger })).status, 404);
    assert.equal((await api("DELETE", path, { token })).status, 200);
  });

  test("moderated and unknown profiles are 404", async () => {
    const token = await member("a@test.com");
    await profile(1, { status: "archived" });
    for (const id of ["1", "2", "abc"]) {
      assert.equal((await api("GET", `/biodatabyid/${id}`, { token })).status, 404);
    }
  });

  test("favourites belong to the logged-in member", async () => {
    await profile(1);
    const a = await member("a@test.com");
    const b = await member("b@test.com");
    const added = await api("POST", "/addfevorites", { token: a, body: { bioId: 1, Authemail: "b@test.com" } });
    assert.equal(added.status, 201);
    assert.equal((await api("POST", "/addfevorites", { token: a, body: { bioId: 1 } })).status, 409);
    assert.equal((await api("GET", "/myfevorites", { token: a })).body.length, 1);
    assert.equal((await api("GET", "/myfevorites", { token: b })).body.length, 0);
    assert.equal((await api("DELETE", `/deletefevorite/${added.body._id}`, { token: b })).status, 404);
    assert.equal((await api("DELETE", `/deletefevorite/${added.body._id}`, { token: a })).status, 200);
  });

  test("premium listing cannot be self-awarded", async () => {
    await profile(1, { email: "a@test.com" });
    const token = await member("a@test.com");
    assert.equal((await api("POST", "/all-premium-members", { token, body: { bioId: 1 } })).status, 403);
    await User.updateOne({ email: "a@test.com" }, { isPremium: true });
    assert.equal((await api("POST", "/all-premium-members", { token })).status, 201);
  });

  test("success stories are validated and attributed to the member", async () => {
    const token = await member("a@test.com");
    await profile(3, { email: "a@test.com" });
    const body = {
      selfId: 1, partnerId: 2, title: "T", story: "S", rating: 5,
      coupleImage: "https://img.test/c.jpg", marriageDate: "2024-01-01",
    };
    await uploaded([body.coupleImage], "a@test.com");
    const created = await api("POST", "/success-story", { token, body });
    assert.deepEqual([created.status, created.body.selfId, created.body.status], [201, 3, "pending"]);
    for (const bad of [{ coupleImage: "" }, { rating: 9 }, { partnerId: 3 }, { marriageDate: "2999-01-01" }]) {
      assert.equal((await api("POST", "/success-story", { token, body: { ...body, ...bad } })).status, 400);
    }
    assert.equal((await api("GET", "/success-story/not-an-id")).status, 404);
  });
});

describe("admin panel (existing behaviour)", () => {
  const adminToken = async () => signAdminToken(await Admin.create({ username: "a", passwordHash: "x", name: "A" }));

  test("create, search, edit and moderate still work", async () => {
    const token = await adminToken();
    const body = { ...validProfile(), email: "m@test.com" };
    await uploaded(body.images);
    const draft = await api("POST", "/admin/profiles", { token, body: { ...body, action: "draft" } });
    assert.equal(draft.status, 201, draft.text);
    assert.equal((await api("GET", "/biodatas")).body.total, 0);

    const id = draft.body.data._id;
    assert.equal((await api("PATCH", `/admin/profiles/${id}`, { token, body: { ...body, action: "publish" } })).status, 200);
    assert.equal((await api("GET", "/biodatas")).body.total, 1);

    const search = await api("GET", `/admin/profiles?q=${encodeURIComponent("+9198")}`, { token });
    assert.deepEqual([search.status, search.body.total], [200, 1]);

    await api("PATCH", `/admin/profiles/${id}/status`, { token, body: { status: "archived" } });
    assert.equal((await api("GET", "/biodatas")).body.total, 0);
    assert.equal((await api("GET", "/admin/stats", { token })).body.profiles.archived, 1);
  });
});

test("malformed JSON is a clean 400", async () => {
  const res = await api("POST", "/contact-enquiries", { raw: "{bad" });
  assert.deepEqual([res.status, res.body.message], [400, "Invalid request"]);
});
