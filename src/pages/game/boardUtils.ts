import type {CellState} from "./Game";

const getNeighbors = (r: number, c: number, width: number, height: number) => {
    const neighbors = [];
    if (r > 0) neighbors.push({ r: r - 1, c });
    if (r < height - 1) neighbors.push({ r: r + 1, c });
    if (c > 0) neighbors.push({ r, c: c - 1 });
    if (c < width - 1) neighbors.push({ r, c: c + 1 });
    return neighbors;
};

const createGroups = (width: number, height: number): number[][] => {
    const groups = Array.from({ length: height }, () => Array(width).fill(-1));
    const groupSizes = Array(width).fill(0);
    const cells : {r: number, c: number}[] = [];
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            cells.push({ r, c });
        }
    }

    // Shuffle cells for random group growth
    for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    // Assign initial group seeds
    for (let i = 0; i < width; i++) {
        const { r, c } = cells[i];
        groups[r][c] = i;
        groupSizes[i]++;
    }

    const fillCells = () => {
        let changed = true;
        while (changed) {
            changed = false;
            for (const { r, c } of cells) {
                if (groups[r][c] === -1) {
                    const neighbors = getNeighbors(r, c, width, height);
                    const adjacentGroups = new Set<number>();
                    for (const n of neighbors) {
                        if (groups[n.r][n.c] !== -1) {
                            adjacentGroups.add(groups[n.r][n.c]);
                        }
                    }

                    if (adjacentGroups.size > 0) {
                        // Prefer smaller groups to balance sizes
                        let bestGroup = -1;
                        let minSize = Infinity;
                        for (const group of adjacentGroups) {
                            if (groupSizes[group] < minSize) {
                                minSize = groupSizes[group];
                                bestGroup = group;
                            }
                        }
                        if (bestGroup !== -1) {
                            groups[r][c] = bestGroup;
                            groupSizes[bestGroup]++;
                            changed = true;
                        }
                    }
                }
            }
        }
    };

    fillCells();

    // Ensure all cells are filled
    const unassigned = cells.filter(({ r, c }) => groups[r][c] === -1);
    for (const { r, c } of unassigned) {
        const neighbors = getNeighbors(r, c, width, height);
        const assignedNeighbor = neighbors.find(n => groups[n.r][n.c] !== -1);
        if (assignedNeighbor) {
            const group = groups[assignedNeighbor.r][assignedNeighbor.c];
            groups[r][c] = group;
            groupSizes[group]++;
        }
    }


    return groups;
};

const isSafe = (board: CellState[][], row: number, col: number, width: number, height: number): boolean => {
    // Check row, column, and group
    for (let i = 0; i < width; i++) {
        if (i !== col && board[row][i].status === "Queen") return false;
    }
    for (let i = 0; i < height; i++) {
        if (i !== row && board[i][col].status === "Queen") return false;
    }
    const group = board[row][col].group;
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            if (board[r][c].group === group && (r !== row || c !== col) && board[r][c].status === "Queen") {
                return false;
            }
        }
    }

    // Check adjacent cells (including diagonals)
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < height && nc >= 0 && nc < width && board[nr][nc].status === "Queen") {
                return false;
            }
        }
    }

    return true;
};

const solveBoard = (board: CellState[][], col: number, width: number, height: number): boolean => {
    if (col >= width) {
        return true;
    }

    const rows = Array.from({ length: height }, (_, i) => i);
    // Shuffle rows to get random valid placements
    for (let i = rows.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rows[i], rows[j]] = [rows[j], rows[i]];
    }

    for (const row of rows) {
        if (isSafe(board, row, col, width, height)) {
            board[row][col].status = "Queen";
            if (solveBoard(board, col + 1, width, height)) {
                return true;
            }
            board[row][col].status = "Empty"; // backtrack
        }
    }

    return false;
};


export const generateBoard = (width: number, height: number): CellState[][] => {
    let solutionBoard: CellState[][] | null = null;
    let attempts = 0;

    while (!solutionBoard && attempts < 100) {
        const groupLayout = createGroups(width, height);
        const board = Array.from({ length: height }, (_v, r) =>
            Array.from({ length: width }, (_v, c) => ({
                hasQueen: false,
                group: groupLayout[r][c],
                status: "Empty",
                className: "",
            } as CellState))
        );

        if (solveBoard(board, 0, width, height)) {
            solutionBoard = board;
        }
        attempts++;
    }


    if (solutionBoard) {
        const puzzleBoard = JSON.parse(JSON.stringify(solutionBoard));
        for(let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                puzzleBoard[r][c].hasQueen = solutionBoard[r][c].status === "Queen";
                puzzleBoard[r][c].status = "Empty";
                puzzleBoard[r][c].className = "";
            }
        }
        return puzzleBoard;
    } else {
        console.error("Could not generate a valid board.");
        // Return an empty board as a fallback
        return Array.from({ length: height }, () =>
            Array.from({ length: width }, () => ({
                hasQueen: false,
                group: -1,
                status: "Empty",
                className: "",
            } as CellState))
        );
    }
};
