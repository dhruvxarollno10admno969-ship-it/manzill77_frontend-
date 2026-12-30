
import { useState } from "react";

import VendorSidebar from "./VendorSidebar";
import VendorTopbar from "./VendorTopbar";

import "../style/VendorLayout.css"
function VendorLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = () => setSidebarOpen(true);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="vendor-layout">
      <VendorSidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      <div className="vendor-main">
        <VendorTopbar onMenuClick={openSidebar} />

        <main className="vendor-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export default VendorLayout;
