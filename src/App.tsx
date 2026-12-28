import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

import { useIsMobile } from "./hooks/use-mobile";

function App() {
  const mobile = useIsMobile();
  return (
    <TooltipProvider>
      <SonnerToaster
        position={mobile ? "top-center" : "bottom-center"}
        duration={2200}
        visibleToasts={1}
        closeButton={!mobile}
        theme="system"
        toastOptions={{
          classNames: {
            closeButton: "text-foreground hover:text-foreground/80",
            toast: "bg-background border-border text-foreground",
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  );
}

export default App;
