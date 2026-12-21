import { useContext } from "react";
import { Navigate, useLocation } from "react-router";
import { AuthContext } from "../Contex/AuthProvider";


const PrivateAdmin = ({ children }) => {
  const { user, authChecked, authUser, authUserLoading } = useContext(AuthContext);
  const location = useLocation();

  const isAdmin = authUser?.role === "admin";

  // Also wait for the role, or a page refresh would bounce admins to "/".
  if (!authChecked || authUserLoading) {
    return <div className="text-center mt-10 text-xl">Loading...</div>;
  }

  if (user && isAdmin) {
    return children;
  }

  return <Navigate to="/" state={{ from: location }} replace />;
};

export default PrivateAdmin;
