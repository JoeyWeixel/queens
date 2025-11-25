import {Crown, X} from "lucide-react";
import type { CellState } from "@/pages/game/Game";
import type {HTMLAttributes} from "react";
import { twMerge } from "tailwind-merge";

type CellProps = HTMLAttributes<HTMLDivElement> & {
    state: CellState;
};

const Cell: React.FC<CellProps> = ({ state, className, ...props }) => {
    const content = (() => {
        switch (state.status) {
            case "Empty":
                return null;
            case "Eliminated":
                return <X />;
            case "Queen":
                return <Crown fill={state.isWin ? "gold" : state.className === "conflict" ? "red" : "black"} />;
            default:
                return null;
        }
    })();

    return (
        <div className={twMerge("border border-foreground min-h-12 aspect-square flex items-center justify-center hover:cursor-pointer", className)} {...props}>
            {content}
        </div>
    );
};

export default Cell;