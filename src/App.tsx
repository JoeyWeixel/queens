import router from "@/components/routing/Router";
import { RouterProvider } from "react-router/dom";

const App = () => {
    return (
        <div className="w-full h-full overflow-hidden">
            <RouterProvider router={router} />
        </div>
    )
}

export default App;
