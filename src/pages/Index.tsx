// Redirect to Applications page as the main student portal page
import { Navigate } from "react-router-dom";

const Index = () => {
  return <Navigate to="/applications" replace />;
};

export default Index;
