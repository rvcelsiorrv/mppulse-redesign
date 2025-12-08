import { Outlet } from "react-router-dom";
import Header from "./Header";
import { Footer } from "./Footer";

const Layout = ({isAdmin}) => {
  return (
    <div className="flex flex-col min-h-screen">
      {/* <Header /> */}
      <main className="flex-1">
        <Outlet isAdmin={isAdmin}/>
      </main>
      {/* <div className="content-container"> */}
      <Footer isAdmin={isAdmin}/>
      {/* </div> */}
    </div>
  );
};

export default Layout;
