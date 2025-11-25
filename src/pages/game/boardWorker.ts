import type {CellState} from "./Game";

const getNeighbors = (r: number, c: number, width: number, height: number) => {
    const neighbors = [];
    if (r > 0) neighbors.push({ r: r - 1, c });
    if (r < height - 1) neighbors.push({ r: r + 1, c });
    if (c > 0) neighbors.push({ r, c: c - 1 });
    if (c < width - 1) neighbors.push({ r, c: c + 1 });
    return neighbors;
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
    if (group !== -1) {
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (board[r][c].group === group && (r !== row || c !== col) && board[r][c].status === "Queen") {
                    return false;
                }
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

const solveBoard = (board: CellState[][], col: number, width: number, height: number, solutions: CellState[][][]): void => {
    if (solutions.length > 1) {
        return; // Stop if we already found multiple solutions
    }
    if (col >= width) {
        solutions.push(JSON.parse(JSON.stringify(board)));
        return;
    }

    for (let row = 0; row < height; row++) {
        if (isSafe(board, row, col, width, height)) {
            board[row][col].status = "Queen";
            solveBoard(board, col + 1, width, height, solutions);
            board[row][col].status = "Empty"; // backtrack
        }
    }
};

const countSolutions = (board: CellState[][], width: number, height: number): number => {
    const solutions: CellState[][][] = [];
    solveBoard(JSON.parse(JSON.stringify(board)), 0, width, height, solutions);
    return solutions.length;
};

const generateBoard = (width: number, height: number): CellState[][] => {
    let attempts = 0;
    while (attempts < 100) {
        attempts++;
        // 1. Generate a complete, valid solution.
        const solution: CellState[][] = Array.from({ length: height }, () =>
            Array.from({ length: width }, () => ({
                hasQueen: false, group: -1, status: "Empty", className: "",
            } as CellState))
        );

        const solutions: CellState[][][] = [];
        solveBoard(solution, 0, width, height, solutions);

        if (solutions.length === 0) {
            continue; // Should not happen with an empty board, but as a safeguard.
        }
        const solvedBoard = solutions[Math.floor(Math.random() * solutions.length)];

        // 2. Assign groups based on the solution's queen positions.
        const queenPositions: { r: number, c: number }[] = [];
        solvedBoard.forEach((row, r) => {
            row.forEach((cell, c) => {
                if (cell.status === "Queen") {
                    queenPositions.push({ r, c });
                }
            });
        });

        const puzzleBoard = JSON.parse(JSON.stringify(solvedBoard));
        puzzleBoard.forEach((row: CellState[]) => row.forEach((cell: CellState) => {
            cell.status = "Empty";
            cell.className = "";
        }));

        const groupMapping: number[] = Array.from({length: width}, (_, i) => i);
        // Shuffle group mapping for variety
        for (let i = groupMapping.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [groupMapping[i], groupMapping[j]] = [groupMapping[j], groupMapping[i]];
        }

        const cellsToAssign = [];
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                let isQueen = false;
                for (let i = 0; i < queenPositions.length; i++) {
                    if (queenPositions[i].r === r && queenPositions[i].c === c) {
                        puzzleBoard[r][c].group = groupMapping[i];
                        isQueen = true;
                        break;
                    }
                }
                if (!isQueen) {
                    cellsToAssign.push({r, c});
                }
            }
        }

        // 3. Create contiguous groups by assigning remaining cells.
        let changed = true;
        while (changed) {
            changed = false;
            for (let i = cellsToAssign.length - 1; i >= 0; i--) {
                const { r, c } = cellsToAssign[i];
                const neighbors = getNeighbors(r, c, width, height);
                const neighboringGroups = [...new Set(neighbors.map(n => puzzleBoard[n.r][n.c].group).filter(g => g !== -1))];

                if (neighboringGroups.length > 0) {
                    puzzleBoard[r][c].group = neighboringGroups[Math.floor(Math.random() * neighboringGroups.length)];
                    cellsToAssign.splice(i, 1);
                    changed = true;
                }
            }
        }

        // 4. Verify the generated puzzle has a unique solution.
        if (countSolutions(puzzleBoard, width, height) === 1) {
            // Set hasQueen for the final puzzle
            queenPositions.forEach(({r, c}) => {
                puzzleBoard[r][c].hasQueen = true;
            });
            return puzzleBoard;
        }
    }

    console.error("Failed to generate a board with a unique solution after 100 attempts.");
    // Fallback to an empty board if generation fails.
    return Array.from({ length: height }, () =>
        Array.from({ length: width }, () => ({
            hasQueen: false, group: -1, status: "Empty", className: "",
        } as CellState))
    );
};

self.onmessage = (e: MessageEvent) => {
    const { width, height } = e.data;
    const board = generateBoard(width, height);
    self.postMessage(board);
};
