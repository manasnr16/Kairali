import { lazy } from "react";
import { createBrowserRouter, Navigate, Outlet } from "react-router";
import MainLayout from "../MainLayout/MainLayout";
import HomePage from "../Pages/HomePage";

// Everything below is only needed once the visitor navigates away from the
// homepage, so it's split into its own chunk instead of bloating the first
// load every visitor pays for.
const LoginPage = lazy(() => import("../Pages/LoginPage"));
const RegisterPage = lazy(() => import("../Pages/RegisterPage"));
const BiodatasPage = lazy(() => import("../Pages/BiodatasPage/BiodatasPage"));

// Layouts
const UserDashboardLayout = lazy(() => import("../MainLayout/UserDashboardLayout"));
const AdminDashboardLayout = lazy(() => import("../MainLayout/AdminDashboardLayout"));

// User Pages
const MyFavourites = lazy(() => import("../Pages/DashBoard/User/MyFavourites"));
const EditBiodata = lazy(() => import("../Pages/DashBoard/User/EditBiodata"));
const ViewBiodata = lazy(() => import("../Pages/DashBoard/User/ViewBiodata"));
const MyContactRequest = lazy(() => import("../Pages/DashBoard/User/MyContactRequest"));
const GotMarried = lazy(() => import("../Pages/DashBoard/User/GotMarried"));

// Admin Pages
const AdminDashboardHome = lazy(() => import("../Pages/DashBoard/Admin/AdminDashboardHome"));
const ManageUsers = lazy(() => import("../Pages/DashBoard/Admin/ManageUsers"));
const ApprovedPremium = lazy(() => import("../Pages/DashBoard/Admin/ApprovedPremium"));
const ApprovedContactRequest = lazy(() => import("../Pages/DashBoard/Admin/ApprovedContactRequest"));


// Route Guards (Assuming you'll implement them)
import PrivateRoute from "./PrivateRoute";
const SuccessStories = lazy(() => import("../Pages/DashBoard/Admin/SuccessStories"));
const BiodataDetails = lazy(() => import("../Components/BiodataDetails"));
const CheckoutPage = lazy(() => import("../Pages/CheckoutPage"));
import PrivateAdmin from "./PrivateAdmin";
const Contact = lazy(() => import("../Pages/Contact"));
const legalPage = (name) => lazy(() => import("../Pages/Legal/LegalPage").then((m) => ({ default: m[name] })));
const PrivacyPolicyPage = legalPage("PrivacyPolicyPage");
const TermsOfServicePage = legalPage("TermsOfServicePage");
const SafetyGuidelinesPage = legalPage("SafetyGuidelinesPage");
const NotFoundPage = lazy(() => import("../Pages/NotFoundPage"));
const AboutPage = lazy(() => import("../Pages/AboutPage"));
const SuccessStoryBlog = lazy(() => import("../Components/SuccessStoryBlog"));
const SuccessStoryDetails = lazy(() => import("../Components/SuccessStoryDetails"));

// /admin control panel (separate username/password auth, not Firebase)
import { AdminAuthProvider } from "../Contex/AdminAuthContext";
import AdminPrivateRoute from "./AdminPrivateRoute";
const AdminLoginPage = lazy(() => import("../Pages/AdminPanel/AdminLoginPage"));
const AdminPanelLayout = lazy(() => import("../Pages/AdminPanel/AdminPanelLayout"));
const AdminStatsPage = lazy(() => import("../Pages/AdminPanel/AdminStatsPage"));
const AdminProfilesPage = lazy(() => import("../Pages/AdminPanel/AdminProfilesPage"));
const AdminAddProfilePage = lazy(() => import("../Pages/AdminPanel/AdminAddProfilePage"));
const AdminEnquiriesPage = lazy(() => import("../Pages/AdminPanel/AdminEnquiriesPage"));
const AdminUnusedPhotosPage = lazy(() => import("../Pages/AdminPanel/AdminUnusedPhotosPage"));
const AdminEditProfilePage = lazy(() => import("../Pages/AdminPanel/AdminEditProfilePage"));




export const router = createBrowserRouter([
  {
    path: "/",
    Component: MainLayout,
    children: [
      {
        path: "/",
        index: true,
        Component: HomePage,
      },
      {
        path: "/loginpage",
        Component: LoginPage,
      },
      {
        path: "/registerpage",
        Component: RegisterPage,
      },
      {
        path: "/biodataspage",
        Component: BiodatasPage,
      },
      {
        path: "/biodata/:biodataId",
        element: <PrivateRoute><BiodataDetails></BiodataDetails></PrivateRoute>
      },
      {
        path: "/checkout/:bioId",
        element: <PrivateRoute><CheckoutPage /></PrivateRoute>
      },
      {
        path: "/contact",
        Component: Contact
      },
      {
        path: "/about",
        Component: AboutPage
      },
      {
        path: "/blog",
        Component: SuccessStoryBlog
      },
      {
        path: "/success-story/:storyId",
        Component: SuccessStoryDetails
      },
      {
        path: "/privacy-policy",
        Component: PrivacyPolicyPage
      },
      {
        path: "/terms-of-service",
        Component: TermsOfServicePage
      },
      {
        path: "/safety-guidelines",
        Component: SafetyGuidelinesPage
      },
      {
        path: "*",
        Component: NotFoundPage
      }
    ],
  },

  // ✅ User Dashboard Routes
  {
    path: "/userDashboard",
    element: (
      <PrivateRoute>
        <UserDashboardLayout />

      </PrivateRoute>
    ),
    children: [
      {
        path: "/userDashboard",
        index: true,
        element: <ViewBiodata />,
      },
      {
        path: "editbio",
        element: <EditBiodata />,
      },

      {
        path: "myContactRequest",
        element: <MyContactRequest />,
      },
      {
        path: "favourites",
        element: <MyFavourites />,
      },
      {
        path: "gotMarried",
        element: <GotMarried />,
      },
    ],
  },

  // ✅ Admin Dashboard Routes
  {
    path: "/adminDashboard",
    element: (

      <PrivateAdmin>
        <AdminDashboardLayout />
      </PrivateAdmin>
    ),
    children: [
      {
        index: true,
        element: <AdminDashboardHome />,
      },
      {
        path: "manage",
        element: <ManageUsers />,
      },
      {
        path: "approvedPremium",
        element: <ApprovedPremium />,
      },
      {
        path: "approvedContactRequest",
        element: <ApprovedContactRequest />,
      },
      {
        path: "successStories",
        element: <SuccessStories />,
      },
    ],
  },

  // ✅ /admin control panel — username/password staff login, isolated from
  // the Firebase-based site auth used everywhere else.
  {
    path: "/admin",
    element: (
      <AdminAuthProvider>
        <Outlet />
      </AdminAuthProvider>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/admin/login" replace />,
      },
      {
        path: "login",
        element: <AdminLoginPage />,
      },
      {
        path: "dashboard",
        element: (
          <AdminPrivateRoute>
            <AdminPanelLayout />
          </AdminPrivateRoute>
        ),
        children: [
          {
            index: true,
            element: <AdminStatsPage />,
          },
          {
            path: "profiles",
            element: <AdminProfilesPage />,
          },
          {
            path: "profiles/new",
            element: <AdminAddProfilePage />,
          },
          {
            path: "profiles/:id/edit",
            element: <AdminEditProfilePage />,
          },
          {
            path: "enquiries",
            element: <AdminEnquiriesPage />,
          },
          {
            path: "unused-photos",
            element: <AdminUnusedPhotosPage />,
          },
        ],
      },
    ],
  },
]);
