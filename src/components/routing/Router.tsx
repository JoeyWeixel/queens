import { createBrowserRouter } from "react-router";
import Game from "@/pages/game/Game";

const router = createBrowserRouter([
    {
        path: "/",
        element: <Game/>,
    },
]);

export default router;
