import Cell from "@/pages/game/components/Cell";
import {useEffect, useRef, useState} from "react";

/**
 * What are my states for clicking/dragging
 *
 * Clicking is fairly simple
 * -Empty --> Click --> Eliminated
 * -Eliminated --> Click --> Queen
 * -Queen --> Click --> Empty
 *
 * Dragging is much more nuanced
 *
 * -Empty --> Start Drag --> Leave Cell --> Eliminated
 * -Start Drag on Empty --> Enter Empty --> Eliminated
 * -Start Drag on Empty --> Enter Eliminated --> No Change
 * -Start Drag on Empty --> Enter Queen --> No Change
 * -Eliminated --> Start Drag --> Leave Cell --> Empty
 * -Start Drag on Eliminated --> Enter Empty --> No Change
 * -Start Drag on Eliminated --> Enter Eliminated --> Empty
 * -Start Drag on Eliminated --> Enter Queen --> No Change
 *
 */

/**
 * Rules of Queens-
 * - One queen per row, column, and group
 * - Groups are defined as contiguous blocks of cells
 * - If a queen is placed in a row, column, or group that already has a queen, it is marked as a conflict
 * - A win is achieved when all queens are placed without conflicts
 * - No two queens may touch each other orthogonally or diagonally
 * - Queen positions must be able to be deduced logically without guessing
 * - The puzzle must have a unique solution
 * - A win is achieved when all queens are placed without conflicts
 * - The board is always anNxN grid with N groups and therefore N queens to place
 */


type CellStatus = "Empty" | "Eliminated" | "Queen";
type DragStatus = "None" | "Eliminating" | "Emptying";

export type CellState = {
    hasQueen: boolean;
    group: number;
    status: CellStatus;
    className: string;
    isWin?: boolean;
}

const checkConflicts = (board: CellState[][]): CellState[][] => {
    const newBoard = board.map(row => row.map(cell => ({ ...cell, className: "" })));
    const queenPositions: { row: number, col: number }[] = [];

    newBoard.forEach((row, r) => {
        row.forEach((cell, c) => {
            if (cell.status === "Queen") {
                queenPositions.push({ row: r, col: c });
            }
        });
    });

    const rowCounts = new Array(newBoard.length).fill(0);
    const colCounts = new Array(newBoard[0].length).fill(0);
    const groupCounts = new Map<number, number>();

    queenPositions.forEach(({ row, col }) => {
        rowCounts[row]++;
        colCounts[col]++;
        const group = newBoard[row][col].group;
        if (group !== -1) {
            groupCounts.set(group, (groupCounts.get(group) || 0) + 1);
        }
    });

    const conflictingQueens = new Set<string>();

    queenPositions.forEach(({ row, col }) => {
        const group = newBoard[row][col].group;
        const groupConflict = group !== -1 && (groupCounts.get(group) || 0) > 1;
        if (rowCounts[row] > 1 || colCounts[col] > 1 || groupConflict) {
            conflictingQueens.add(`${row},${col}`);
        }
    });

    // Check for adjacent queens
    for (let i = 0; i < queenPositions.length; i++) {
        for (let j = i + 1; j < queenPositions.length; j++) {
            const q1 = queenPositions[i];
            const q2 = queenPositions[j];

            const dx = Math.abs(q1.col - q2.col);
            const dy = Math.abs(q1.row - q2.row);

            if ((dx === 1 && dy === 0) || (dx === 0 && dy === 1) || (dx === 1 && dy === 1)) {
                conflictingQueens.add(`${q1.row},${q1.col}`);
                conflictingQueens.add(`${q2.row},${q2.col}`);
            }
        }
    }

    conflictingQueens.forEach(pos => {
        const [row, col] = pos.split(',').map(Number);
        newBoard[row][col].className = "conflict";
    });

    return newBoard;
}


const Game = () => {
    const width = 9;
    const height = 9;

    const isDragging = useRef(false);
    const [dragStatus, setDragStatus] = useState<DragStatus>("None");
    const [isWin, setIsWin] = useState(false);
    const [time, setTime] = useState(0);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        const handleMouseUp = () => {
            setDragStatus("None");
            isDragging.current = false;
        };

        window.addEventListener("mouseup", handleMouseUp);

        return () => {
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, []);

    const [board, setBoard] = useState<CellState[][] | null>(null);

    const startTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setTime(0);
        timerRef.current = setInterval(() => {
            setTime(prevTime => prevTime + 1);
        }, 1000);
    };

    const stopTimer = () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
        }
    };

    const generateNewBoard = () => {
        setIsWin(false);
        setBoard(null);
        const worker = new Worker(new URL('./boardWorker.ts', import.meta.url), { type: 'module' });
        worker.postMessage({ width, height });
        worker.onmessage = (e) => {
            setBoard(e.data);
            worker.terminate();
            startTimer();
        };
    };

    useEffect(() => {
        generateNewBoard();
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        }
    }, [width, height]);

    useEffect(() => {
        if (!board) return;

        const queenCount = board.flat().filter(cell => cell.status === 'Queen').length;
        const hasConflicts = board.flat().some(cell => cell.className === 'conflict');

        if (queenCount === width && !hasConflicts) {
            setIsWin(true);
            stopTimer();
        } else {
            if(isWin) {
                setIsWin(false);
                startTimer();
            }
        }
    }, [board, width, isWin]);

    if (!board) {
        return <div>Generating board...</div>;
    }

    const rotateCell = (row: number, col: number) => {
        setBoard(prev => {
            if (!prev) return null;
            const next = prev.map(r => r.map(c => ({...c})));
            const cellToChange = next[row][col];
            switch (cellToChange.status) {
                case "Empty": cellToChange.status = "Eliminated"; break;
                case "Queen": cellToChange.status = "Empty"; break;
                case "Eliminated": cellToChange.status = "Queen"; break;
            }
            return checkConflicts(next);
        });
    };

    const updateCell = (row: number, col: number, value: CellStatus) => {
        setBoard(prev => {
            if (!prev) return null;
            const next = prev.map(r => r.map(c => ({...c})));
            const cellToChange = next[row][col];
            cellToChange.status = value;
            return checkConflicts(next);
        });
    };

    const groupColors = [
        "bg-red-300/90",
        "bg-blue-300/90",
        "bg-green-300/90",
        "bg-yellow-300/90",
        "bg-purple-300/90",
        "bg-pink-300/90",
        "bg-indigo-300/90",
        "bg-teal-300/90",
        "bg-orange-300/90",
    ];

    return (
        <div className={"w-full h-full flex flex-col items-center justify-center gap-4 shrink-0"}>
            <div className="flex justify-center w-full max-w-lg">
                <div className="text-2xl font-bold">
                    {Math.floor(time / 60).toString().padStart(2, '0')}:{ (time % 60).toString().padStart(2, '0') }
                </div>

            </div>
            <div
                className={`grid grid-cols-9 grid-rows-9 aspect-square border-4 border-foreground`}
            >
                {
                    board.map((row, i) => (
                        row.map((thisState, j) => {
                            const classNames = [];
                            const bgColor = thisState.group !== -1 ? groupColors[thisState.group % groupColors.length] : "";
                            classNames.push(bgColor);

                            // Top border
                            if (i > 0 && board[i - 1][j].group !== thisState.group) {
                                classNames.push("border-t-2 border-t-foreground");
                            }
                            // Bottom border
                            if (i < height - 1 && board[i + 1][j].group !== thisState.group) {
                                classNames.push("border-b-2 border-b-foreground");
                            }
                            // Left border
                            if (j > 0 && board[i][j - 1].group !== thisState.group) {
                                classNames.push("border-l-2 border-l-foreground");
                            }
                            // Right border
                            if (j < width - 1 && board[i][j + 1].group !== thisState.group) {
                                classNames.push("border-r-2 border-r-foreground");
                            }

                            return (
                                <Cell key={`(${i},${j})`}
                                      className={classNames.join(" ")}
                                      onClick={() => {
                                          if (isDragging.current) {
                                              return;
                                          }
                                          rotateCell(i, j)
                                      }}
                                      onMouseEnter={(e) => {
                                          if (e.buttons === 1) {
                                              isDragging.current = true;
                                              if (dragStatus === "Eliminating" && thisState.status === "Empty") {
                                                  updateCell(i, j, "Eliminated");
                                              } else if (dragStatus === "Emptying" && thisState.status === "Eliminated") {
                                                  updateCell(i, j, "Empty");
                                              }
                                          }
                                      }}
                                      onMouseLeave={() => {
                                          if (dragStatus === "Eliminating" && thisState.status === "Empty") {
                                              updateCell(i, j, "Eliminated");
                                          } else if (dragStatus === "Emptying" && thisState.status === "Eliminated") {
                                              updateCell(i, j, "Empty");
                                          }
                                      }}
                                      onMouseDown={() => {
                                          isDragging.current = false;
                                          switch (thisState.status) {
                                              case "Empty":
                                                  setDragStatus("Eliminating");
                                                  break;
                                              case "Eliminated":
                                                  setDragStatus("Emptying");
                                                  break;
                                              case "Queen":
                                                  setDragStatus("None");
                                                  break;
                                          }
                                      }}

                                      state={{...thisState, isWin}}
                                />
                            )
                        })
                    ))
                }
            </div>
            <button onClick={generateNewBoard} className="px-6 py-2 bg-primary text-primary-foreground rounded-md">
                New Board
            </button>
        </div>
    )
};

export default Game;
