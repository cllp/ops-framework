import { createRoot } from "react-dom/client";
import { OpsModal } from "OPS_DIST";
const size = new URLSearchParams(location.search).get("size") || "sm";
createRoot(document.getElementById("root")).render(<OpsModal open onOpenChange={() => {}} title="Ta bort posten?" size={size} description="En påhittad kostnad för mätning."><p>Kontorsfika</p></OpsModal>);
