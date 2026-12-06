import React from "react";
import StorageBoundary from "./StorageBoundary";
import AppRoutes from "./Routing/Routes";

const App = () => {
  return <StorageBoundary><AppRoutes /></StorageBoundary>;
};

export default App;