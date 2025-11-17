const gameState = {
    board: [],
    currentPlayer: 'white',
    selectedPiece: null,
    possibleMoves: [],
    turn: 0,
    player1Time: 10 * 60,
    player2Time: 10 * 60,
    timerInterval: null,
    lastMove: null, //Will be used for En Passant
    gameOver: false,
    winner: null,
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    enPassantTarget: null, // { row, col } square a pawn can move TO
    isPromoting: null // { row, col, color } if a pawn is waiting for promotion
};

const PlayerColor = Object.freeze({
    WHITE: 'white',
    BLACK: 'black'
});

const PieceType = Object.freeze({
    KING: 'king',
    QUEEN: 'queen',
    ROOK: 'rook',
    BISHOP: 'bishop',
    KNIGHT: 'knight',
    PAWN: 'pawn'
});

const pieces = {
    [PlayerColor.BLACK]: {
        [PieceType.KING]: 'https://static.stands4.com/images/symbol/1/3398_black-king.png',
        [PieceType.QUEEN]: 'https://static.stands4.com/images/symbol/1/3399_black-queen.png',
        [PieceType.ROOK]: 'https://static.stands4.com/images/symbol/1/3400_black-rook.png',
        [PieceType.BISHOP]: 'https://static.stands4.com/images/symbol/1/3401_black-bishop.png',
        [PieceType.KNIGHT]: 'https://static.stands4.com/images/symbol/1/3402_black-knight.png',
        [PieceType.PAWN]: 'https://static.stands4.com/images/symbol/1/3403_black-pawn.png'
    },
    [PlayerColor.WHITE]: {
        [PieceType.KING]: 'https://static.stands4.com/images/symbol/1/3404_white-king.png',
        [PieceType.QUEEN]: 'https://static.stands4.com/images/symbol/1/3405_white-queen.png',
        [PieceType.ROOK]: 'https://static.stands4.com/images/symbol/1/3406_white-rook.png',
        [PieceType.BISHOP]: 'https://static.stands4.com/images/symbol/1/3407_white-bishop.png',
        [PieceType.KNIGHT]: 'https://static.stands4.com/images/symbol/1/3408_white-knight.png',
        [PieceType.PAWN]: 'https://static.stands4.com/images/symbol/1/3409_white-pawn.png'
    }
};

function isValidBoardPosition(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function isOpponentPiece(row, col, currentPlayerColor) {
    if (!isValidBoardPosition(row, col)) return false;
    const piece = gameState.board[row][col];
    return piece && piece.color !== currentPlayerColor;
}

function isEmptySquare(row, col) {
    if (!isValidBoardPosition(row, col)) return false;
    return gameState.board[row][col] === null;
}

class Piece {
    constructor(color, type) {
        this.color = color;
        this.type = type;
        this.hasMoved = false; // Critical for Castling
    }
    getPossibleMoves(board, row, col) {
        throw new Error("getPossibleMoves() must be implemented by concrete Piece classes.");
    }
}

class Pawn extends Piece {
    constructor(color) {
        super(color, PieceType.PAWN);
    }
    
    getPossibleMoves(board, row, col) {
        const moves = [];
        const direction = (this.color === PlayerColor.WHITE) ? -1 : 1;
        const startRow = (this.color === PlayerColor.WHITE) ? 6 : 1;
    
        const oneStepForwardRow = row + direction;
        if (isValidBoardPosition(oneStepForwardRow, col) && isEmptySquare(oneStepForwardRow, col)) {
            moves.push({ row: oneStepForwardRow, col: col });
    
            //Two Step Move
            if (row === startRow) {
                const twoStepsForwardRow = row + 2 * direction;
                if (isValidBoardPosition(twoStepsForwardRow, col) && isEmptySquare(twoStepsForwardRow, col)) {
                    moves.push({ row: twoStepsForwardRow, col: col, isTwoStep: true });
                }
            }
        }
    
        //Captures
        const captureCols = [col - 1, col + 1];
        for(const c of captureCols){
            if(isValidBoardPosition(oneStepForwardRow,c)){
                //Regular Capture
                if (isOpponentPiece(oneStepForwardRow, c, this.color)) {
                    moves.push({ row: oneStepForwardRow, col: c });
                }
                //En Passant
                const enPassantTarget = gameState.enPassantTarget;
                if(enPassantTarget && enPassantTarget.row === oneStepForwardRow && enPassantTarget.col === c){
                    moves.push({ row: oneStepForwardRow, col: c, isEnPassant: true });
                }
            }
        }
        return moves;
    }
}

class Rook extends Piece {
    constructor(color) {
        super(color, PieceType.ROOK);
    }
    
    getPossibleMoves(board, row, col) {
        const moves = [];
        const directions = [
            { dr: -1, dc: 0 },
            { dr: 1, dc: 0 },
            { dr: 0, dc: -1 },
            { dr: 0, dc: 1 }
        ];

        for (const dir of directions) {
            let r = row + dir.dr;
            let c = col + dir.dc;

            while (isValidBoardPosition(r, c)) {
                if (isEmptySquare(r, c)) {
                    moves.push({ row: r, col: c });
                } else if (isOpponentPiece(r, c, this.color)) {
                    moves.push({ row: r, col: c });
                    break;
                } else {
                    break;
                }
                r += dir.dr;
                c += dir.dc;
            }
        }
        return moves;
    }
}

class Knight extends Piece {
    constructor(color) {
        super(color, PieceType.KNIGHT);
    }

    getPossibleMoves(board, row, col) {
        const moves = [];
        const knightOffsets = [
            { dr: -2, dc: -1 }, { dr: -2, dc: 1 },
            { dr: 2, dc: -1 }, { dr: 2, dc: 1 },
            { dr: -1, dc: -2 }, { dr: -1, dc: 2 },
            { dr: 1, dc: -2 }, { dr: 1, dc: 2 }
        ];
        for (const offset of knightOffsets) {
            let targetRow = row + offset.dr;
            let targetCol = col + offset.dc;
    
            if (isValidBoardPosition(targetRow, targetCol)) {
                if (isEmptySquare(targetRow, targetCol) || isOpponentPiece(targetRow, targetCol, this.color)) {
                    moves.push({ row: targetRow, col: targetCol });
                }
            } 
        }
        return moves;
    }
}

class Bishop extends Piece {
    constructor(color) {
        super(color, PieceType.BISHOP);
    }
   
    getPossibleMoves(board, row, col) {
        const moves = [];
        const directions = [
            { dr: -1, dc: -1 },
            { dr: -1, dc: 1 },
            { dr: 1, dc: -1 },
            { dr: 1, dc: 1 },
        ];
        for (const dir of directions) {
            let r = row + dir.dr;
            let c = col + dir.dc;

            while (isValidBoardPosition(r, c)) {
                if (isEmptySquare(r, c)) {
                    moves.push({ row: r, col: c });
                } else if (isOpponentPiece(r, c, this.color)) {
                    moves.push({ row: r, col: c });
                    break;
                } else {
                    break;
                }
                r += dir.dr;
                c += dir.dc;
            }
        }
        return moves;
    }
}

class Queen extends Piece {
    constructor(color) {
        super(color, PieceType.QUEEN);
    }
    getPossibleMoves(board, row, col) {
        const rookMoves = new Rook(this.color).getPossibleMoves(board, row, col);
        const bishopMoves = new Bishop(this.color).getPossibleMoves(board, row, col);
        return [...rookMoves, ...bishopMoves];
    }
}

class King extends Piece {
    constructor(color) {
        super(color, PieceType.KING);
    }

    getPossibleMoves(board, row, col) {
        const moves = [];
        const directions = [
            { dr: -1, dc: -1 }, { dr: -1, dc: 0 }, { dr: -1, dc: 1 },
            { dr: 0, dc: -1 },                     { dr: 0, dc: 1 },
            { dr: 1, dc: -1 },  { dr: 1, dc: 0 },  { dr: 1, dc: 1 }
        ];

        for (const dir of directions) {
            const targetRow = row + dir.dr;
            const targetCol = col + dir.dc;

            if (isValidBoardPosition(targetRow, targetCol)) {
                if (isEmptySquare(targetRow, targetCol) || isOpponentPiece(targetRow, targetCol, this.color)) {
                    moves.push({ row: targetRow, col: targetCol });
                }
            }
        }

        // --- Castling Logic ---
            if (!this.hasMoved && !isInCheck(this.color, board)) {
                const opponentColor = (this.color === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;
                // Kingside (O-O)
                const kingsideRook = board[row][col + 3];
                if (kingsideRook && kingsideRook.type === PieceType.ROOK && !kingsideRook.hasMoved &&
                    isEmptySquare(row, col + 1) && isEmptySquare(row, col + 2)){
                    // Check if king passes through or lands on an attacked square
                    if (!isSquareAttacked(row, col + 1, opponentColor, board) && !isSquareAttacked(row, col + 2, opponentColor, board)){
                        moves.push({ row: row, col: col + 2, isCastling: 'kingside' });
                    }
                }
                // Queenside (O-O-O)
                const queensideRook = board[row][col - 4];
                if (queensideRook && queensideRook.type === PieceType.ROOK && !queensideRook.hasMoved &&
                    isEmptySquare(row, col - 1) && isEmptySquare(row, col - 2) && isEmptySquare(row, col - 3)){
                    // Check if king passes through or lands on an attacked square
                    if (!isSquareAttacked(row, col - 1, opponentColor, board) && !isSquareAttacked(row, col - 2, opponentColor, board)){
                        moves.push({ row: row, col: col - 2, isCastling: 'queenside' });
                    }
                }
            }

        return moves;
    }
}

const standardBoardConfig = [
    //Black Pieces
    { piece: new Rook(PlayerColor.BLACK), row: 0, col: 0 },
    { piece: new Knight(PlayerColor.BLACK), row: 0, col: 1 },
    { piece: new Bishop(PlayerColor.BLACK), row: 0, col: 2 },
    { piece: new Queen(PlayerColor.BLACK), row: 0, col: 3 },
    { piece: new King(PlayerColor.BLACK), row: 0, col: 4 },
    { piece: new Bishop(PlayerColor.BLACK), row: 0, col: 5 },
    { piece: new Knight(PlayerColor.BLACK), row: 0, col: 6 },
    { piece: new Rook(PlayerColor.BLACK), row: 0, col: 7 },
    ...Array(8).fill(null).map((_, i) => ({ piece: new Pawn(PlayerColor.BLACK), row: 1, col: i })),

    //White Pieces
    ...Array(8).fill(null).map((_, i) => ({ piece: new Pawn(PlayerColor.WHITE), row: 6, col: i })),
    { piece: new Rook(PlayerColor.WHITE), row: 7, col: 0 },
    { piece: new Knight(PlayerColor.WHITE), row: 7, col: 1 },
    { piece: new Bishop(PlayerColor.WHITE), row: 7, col: 2 },
    { piece: new Queen(PlayerColor.WHITE), row: 7, col: 3 },
    { piece: new King(PlayerColor.WHITE), row: 7, col: 4 },
    { piece: new Bishop(PlayerColor.WHITE), row: 7, col: 5 },
    { piece: new Knight(PlayerColor.WHITE), row: 7, col: 6 },
    { piece: new Rook(PlayerColor.WHITE), row: 7, col: 7 },
];

function initializeBoardData(config = standardBoardConfig) {
    gameState.board = Array(8).fill(null).map(() => Array(8).fill(null));
    config.forEach(item => {
        if (isValidBoardPosition(item.row, item.col)) {
            let newPiece;
            switch(item.piece.type) {
                case PieceType.PAWN:
                     newPiece = new Pawn(item.piece.color);
                     break;
                case PieceType.ROOK:
                     newPiece = new Rook(item.piece.color);
                     break;
                case PieceType.KNIGHT:
                     newPiece = new Knight(item.piece.color);
                     break;
                case PieceType.BISHOP:
                     newPiece = new Bishop(item.piece.color); 
                     break;
                case PieceType.QUEEN: 
                     newPiece = new Queen(item.piece.color); 
                     break;
                case PieceType.KING: 
                     newPiece = new King(item.piece.color); 
                     break;
                default: 
                newPiece = new Piece(item.piece.color, item.piece.type);
            }
            gameState.board[item.row][item.col] = newPiece;
        }
    });
}

function renderBoard() {
    const chessBoard = document.getElementById('chess-board');
    if (!chessBoard) {
        console.error("Chess board element not found!");
        return;
    }
    chessBoard.innerHTML = '';

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            const isLight = (row + col) % 2 === 0;
            square.classList.add('square', isLight ? 'light' : 'dark');
            square.dataset.row = row;
            square.dataset.col = col;

            const pieceData = gameState.board[row][col];
            if (pieceData) {
                const pieceImage = document.createElement('img');
                pieceImage.src = pieces[pieceData.color][pieceData.type];
                pieceImage.alt = `${pieceData.color} ${pieceData.type}`;
                pieceImage.classList.add('piece-image');
                pieceImage.onerror = function() {
                    this.onerror = null;
                    this.src = `https://placehold.co/60x60/${pieceData.color === PlayerColor.WHITE ? 'FFFFFF' : '000000'}/${pieceData.color === PlayerColor.WHITE ? '000000' : 'FFFFFF'}?text=${pieceData.type.substring(0,2).toUpperCase()}`;
                };
                square.appendChild(pieceImage);
            }

            if (!gameState.gameOver && !gameState.isPromoting) {
                square.addEventListener('click', handleSquareClick);
            }
            chessBoard.appendChild(square);
        }
    }
    updateGameMessage();
    updateTimerDisplay();
}

function clearHighlights() {
    document.querySelectorAll('.square').forEach(square => {
        square.classList.remove('selected', 'possible-move');
    });
    gameState.possibleMoves = [];
}

function highlightMoves(moves) {
    moves.forEach(move => {
        const targetSquare = document.querySelector(`.square[data-row="${move.row}"][data-col="${move.col}"]`);
        if (targetSquare) {
            targetSquare.classList.add('possible-move');
        }
    });
}

function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateTimerDisplay() {
    const player1TimerElem = document.getElementById('player1-timer');
    const player2TimerElem = document.getElementById('player2-timer');

    if (player1TimerElem) player1TimerElem.textContent = formatTime(gameState.player1Time);
    if (player2TimerElem) player2TimerElem.textContent = formatTime(gameState.player2Time);
}


function startTimer() {
    stopTimer();
    gameState.timerInterval = setInterval(() => {
        if (gameState.currentPlayer === PlayerColor.WHITE) {
            gameState.player1Time--;
            if (gameState.player1Time <= 0) {
                gameState.player1Time = 0;
                stopTimer();
                gameOver(PlayerColor.BLACK, 'Time out');
            }
        } else {
            gameState.player2Time--;
            if (gameState.player2Time <= 0) {
                gameState.player2Time = 0;
                stopTimer();
                gameOver(PlayerColor.WHITE, 'Time out');
            }
        }
        updateTimerDisplay();
    }, 1000);
}


function stopTimer() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
        gameState.timerInterval = null;
    }
}

function gameOver(winnerColor, reason = '') {
    gameState.gameOver = true;
    gameState.winner = winnerColor;
    stopTimer();
    renderBoard();
    let message = `Game Over! ${winnerColor.charAt(0).toUpperCase() + winnerColor.slice(1)} wins!`;
    if (reason) {
        message += ` (${reason})`;
    }
    const gameMessageElem = document.getElementById('game-message');
    if (gameMessageElem) {
        gameMessageElem.textContent = message;
    }
}

// Deep copy the board to avoid shallow copy issues during simulation
function deepCopyBoard(board) {
    return board.map(row => row.map(piece => {
        if (piece === null) return null;
        let newPiece;
        switch(piece.type) {
            case PieceType.PAWN:
                newPiece = new Pawn(piece.color);
                break;
            case PieceType.ROOK:
                newPiece = new Rook(piece.color);
                break;
            case PieceType.KNIGHT: 
                newPiece = new Knight(piece.color);
                break;
            case PieceType.BISHOP:
                newPiece = new Bishop(piece.color);
                break;
            case PieceType.QUEEN:
                newPiece = new Queen(piece.color);
                break;
            case PieceType.KING:
                newPiece = new King(piece.color);
                break;
            default:
                newPiece = new Piece(piece.color, piece.type);
        }
        newPiece.hasMoved = piece.hasMoved;
        return newPiece;
    }));
}

function isSquareAttacked(row, col, byColor, board) {
    const opponentColor = (byColor === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;

    // 1. Check for Pawn attacks
    const pawnDirection = (byColor === PlayerColor.WHITE) ? - 1 : 1;
    const pawnAttackSources = [
        { r: row + pawnDirection, c: col - 1 },
        { r: row + pawnDirection, c: col + 1 }
    ];
    for (const pos of pawnAttackSources) {
        if (isValidBoardPosition(pos.r, pos.c)) {
            const piece = board[pos.r][pos.c];
            if (piece && piece.type === PieceType.PAWN && piece.color === byColor) {
                return true;
            }
        }
    }
    // 2. Check for Knight attacks
    const knightOffsets = [
        { dr: -2, dc: -1 }, { dr: -2, dc: 1 }, { dr: 2, dc: -1 }, { dr: 2, dc: 1 },
        { dr: -1, dc: -2 }, { dr: -1, dc: 2 }, { dr: 1, dc: -2 }, { dr: 1, dc: 2 }
    ];
    for (const offset of knightOffsets) {
        const r = row + offset.dr;
        const c = col + offset.dc;
        if (isValidBoardPosition(r, c)) {
            const piece = board[r][c];
            if (piece && piece.type === PieceType.KNIGHT && piece.color === byColor) {
                return true;
            }
        }
    }

    // 3. Check for King attacks
    const kingOffsets = [
        { dr: -1, dc: -1 }, { dr: -1, dc: 0 }, { dr: -1, dc: 1 }, { dr: 0, dc: -1 },
        { dr: 0, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 0 }, { dr: 1, dc: 1 }
    ];
    for (const offset of kingOffsets) {
        const r = row + offset.dr;
        const c = col + offset.dc;
        if (isValidBoardPosition(r, c)) {
            const piece = board[r][c];
            if (piece && piece.type === PieceType.KING && piece.color === byColor) {
                return true;
            }
        }
    }

    // 4. Check for sliding attacks (Rook, Bishop, Queen)
    const slidingDirections = [
        { dr: -1, dc: 0, types: [PieceType.ROOK, PieceType.QUEEN] }, // North
        { dr: 1, dc: 0, types: [PieceType.ROOK, PieceType.QUEEN] },  // South
        { dr: 0, dc: -1, types: [PieceType.ROOK, PieceType.QUEEN] }, // West
        { dr: 0, dc: 1, types: [PieceType.ROOK, PieceType.QUEEN] },  // East
        { dr: -1, dc: -1, types: [PieceType.BISHOP, PieceType.QUEEN] }, // North-West
        { dr: -1, dc: 1, types: [PieceType.BISHOP, PieceType.QUEEN] },  // North-East
        { dr: 1, dc: -1, types: [PieceType.BISHOP, PieceType.QUEEN] }, // South-West
        { dr: 1, dc: 1, types: [PieceType.BISHOP, PieceType.QUEEN] }   // South-East
    ];
    
    for (const dir of slidingDirections) {
        let r = row + dir.dr;
        let c = col + dir.dc;
        while (isValidBoardPosition(r, c)) {
            const piece = board[r][c];
            if (piece) {
                if (piece.color === byColor && dir.types.includes(piece.type)) {
                    return true;
                }
                break; // Path is blocked (by opponent or friendly piece)
            }
            r += dir.dr;
            c += dir.dc;
        }
    }

    return false;
}

function findKing(color, board) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece.color === color && piece.type === PieceType.KING) {
                return { row: r, col: c };
            }
        }
    }
    return null;
}

function isInCheck(color, board) {
    // Find king position
    let kingPos = findKing(color,board);
    if(!kingPos) return false;
    const opponent = (color === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;
    return isSquareAttacked(kingPos.row, kingPos.col, opponent, board);
}

//Helper function for filtering out the moves that would put the player's own king in check
function getLegalMoves(piece, row, col, board) {
    const pseudoLegalMoves = piece.getPossibleMoves(board, row, col);
    const legalMoves = [];
    for (const move of pseudoLegalMoves) {
        const boardCopy = deepCopyBoard(board);
        
        // Simulate the move
        const pieceCopy = boardCopy[row][col];
        boardCopy[move.row][move.col] = pieceCopy;
        boardCopy[row][col] = null;

        if (move.isEnPassant) {
           const direction = (piece.color === PlayerColor.WHITE) ? 1 : -1;
           const capturedPawnRow = move.row + direction;  // Row behind the landing square
            if (isValidBoardPosition(capturedPawnRow, move.col)) {
               boardCopy[capturedPawnRow][move.col] = null;  // Remove captured pawn
            }
        }
        
        if (move.isCastling) {
            if (move.isCastling === 'kingside') {
                // Move rook from col+3 to col+1
                boardCopy[row][col + 1] = boardCopy[row][col + 3];
                boardCopy[row][col + 3] = null;
            } else { // queenside
                // Move rook from col-4 to col-2? Wait, actually to col-1 for king to col-2
                boardCopy[row][col - 1] = boardCopy[row][col - 4];
                boardCopy[row][col - 4] = null;
            }
        }

        if (!isInCheck(piece.color, boardCopy)) {
            legalMoves.push(move);
        }
    }
    return legalMoves;
}

function hasAnyLegalMoves(color, board) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece.color === color) {
                const moves = getLegalMoves(piece, r, c, board); // Use the legal move generator
                if (moves.length > 0) {
                    return true;
                }
            }
        }
    }
    return false;
}


function isCheckmate(color) {
    if (!isInCheck(color, gameState.board)) return false;
    return !hasAnyLegalMoves(color, gameState.board);
}

function isStalemate(color) {
    if (isInCheck(color, gameState.board)) return false;
    return !hasAnyLegalMoves(color, gameState.board);
}

function makeMove(fromRow, fromCol, toRow, toCol, piece) {
    // Find the full move object from possibleMoves to get flags
    const move = gameState.possibleMoves.find(m => m.row === toRow && m.col === toCol);
    if (!move) return;

    // 1. Reset enPassantTarget for the next turn
    // (This is done *before* checking for a new two-step)
    gameState.enPassantTarget = null;

    // 2. Move the piece on the board
    gameState.board[toRow][toCol] = piece;
    gameState.board[fromRow][fromCol] = null;
    piece.hasMoved = true;

    // 3. Handle special move logic
    if (move.isTwoStep) {
        const enPassantRow = (piece.color === PlayerColor.WHITE) ? toRow + 1 : toRow - 1;  // ← CHANGED: Use toRow!
        gameState.enPassantTarget = { row: enPassantRow, col: fromCol };
    }
    else if (move.isEnPassant) {
        const captureRow = (piece.color === PlayerColor.WHITE) ? toRow + 1 : toRow - 1;
        gameState.board[captureRow][toCol] = null;
    } 
    else if (move.isCastling) {
        if (move.isCastling === 'kingside') {
            const rook = gameState.board[fromRow][fromCol + 3];
            gameState.board[fromRow][fromCol + 1] = rook;
            gameState.board[fromRow][fromCol + 3] = null;
            if (rook) rook.hasMoved = true;
        } else if (move.isCastling === 'queenside') {
            const rook = gameState.board[fromRow][fromCol - 4];
            gameState.board[fromRow][fromCol - 1] = rook;
            gameState.board[fromRow][fromCol - 4] = null;
            if (rook) rook.hasMoved = true;
        }
    }

    gameState.turn++;

    // 4. Check for Pawn Promotion
    if (piece.type === PieceType.PAWN && (toRow === 0 || toRow === 7)) {
        gameState.isPromoting = { row: toRow, col: toCol, color: piece.color };
        showPromotionUI();
        // Stop here. The turn will be finished by handlePromotionChoice.
    } else {
        // 5. If not promoting, finish the turn normally
        finishTurn();
    }

}

function finishTurn() {
    stopTimer();

    const nextPlayer = (gameState.currentPlayer === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;

    // Check for check, checkmate, or stalemate against the *next* player
    const isCheckNow = isInCheck(nextPlayer, gameState.board);
    gameState.isCheck = isCheckNow;
    gameState.isCheckmate = false;
    gameState.isStalemate = false;

    if (isCheckNow) {
        if (isCheckmate(nextPlayer)) {
            gameState.isCheckmate = true;
            const winner = (nextPlayer === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;
            gameOver(winner, 'Checkmate');
        }
    } else if (isStalemate(nextPlayer)) {
        gameState.isStalemate = true;
        gameOver('No one', 'Stalemate'); // Handle stalemate UI as you wish
    }

    // Switch player
    gameState.currentPlayer = nextPlayer;

    clearHighlights();
    gameState.selectedPiece = null;
    renderBoard(); // Render *after* switching player to remove event listeners

    if (!gameState.gameOver) {
        startTimer();
    }
}

function handleSquareClick(event) {
    if (gameState.gameOver || gameState.isPromoting) return;

    const clickedSquare = event.currentTarget;
    const row = parseInt(clickedSquare.dataset.row);
    const col = parseInt(clickedSquare.dataset.col);
    const pieceOnSquare = gameState.board[row][col];

    if (gameState.selectedPiece === null) {
        const piece = pieceOnSquare;
        if (piece && piece.color === gameState.currentPlayer) {
            gameState.selectedPiece = { row, col, piece };
            clickedSquare.classList.add('selected');

            gameState.possibleMoves = getLegalMoves(piece, row, col, gameState.board);
            highlightMoves(gameState.possibleMoves);
        }
    } else {
        const { row: fromRow, col: fromCol, piece: selectedPieceData } = gameState.selectedPiece;

        if (fromRow === row && fromCol === col) {
            clearHighlights();
            gameState.selectedPiece = null;
        } else {
            const isMoveValid = gameState.possibleMoves.some(move => {
                return move.row === row && move.col === col;
            });

            if (isMoveValid) {
                makeMove(fromRow, fromCol, row, col, selectedPieceData);
            } else if (pieceOnSquare && pieceOnSquare.color === gameState.currentPlayer) {
                clearHighlights();
                gameState.selectedPiece = { row, col, piece: pieceOnSquare };
                clickedSquare.classList.add('selected');
                gameState.possibleMoves = getLegalMoves(pieceOnSquare, row, col, gameState.board);
                highlightMoves(gameState.possibleMoves);
            } else {
                clearHighlights();
                gameState.selectedPiece = null;
            }
        }
    }
}

function showPromotionUI() {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'promotion-overlay';
    
    const modal = document.createElement('div');
    modal.id = 'promotion-modal';

    const { color } = gameState.isPromoting;
    const promotionPieces = [PieceType.QUEEN, PieceType.ROOK, PieceType.BISHOP, PieceType.KNIGHT];

    promotionPieces.forEach(pieceType => {
        const pieceImg = document.createElement('img');
        pieceImg.src = pieces[color][pieceType];
        pieceImg.alt = pieceType;
        pieceImg.classList.add('promotion-choice');
        pieceImg.addEventListener('click', () => handlePromotionChoice(pieceType));
        modal.appendChild(pieceImg);
    });

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

function handlePromotionChoice(pieceType) {
    if (!gameState.isPromoting) return;

    const { row, col, color } = gameState.isPromoting;
    
    let newPiece;
    switch(pieceType) {
        case PieceType.ROOK: newPiece = new Rook(color); break;
        case PieceType.BISHOP: newPiece = new Bishop(color); break;
        case PieceType.KNIGHT: newPiece = new Knight(color); break;
        case PieceType.QUEEN:
        default: newPiece = new Queen(color);
    }
    
    newPiece.hasMoved = true;
    gameState.board[row][col] = newPiece;

    // Clean up UI
    const overlay = document.getElementById('promotion-overlay');
    if (overlay) {
        overlay.remove();
    }
    
    gameState.isPromoting = null;

    // Now that promotion is done, finish the turn
    finishTurn();
}

// Update game message UI to show check state as well
function updateGameMessage() {
    const gameMessageElem = document.getElementById('game-message');
    if (gameMessageElem) {
        if (gameState.gameOver) {
            let message = `Game Over! ${gameState.winner.charAt(0).toUpperCase() + gameState.winner.slice(1)} wins!`;
            if (gameState.isStalemate) message = "Game Over! Stalemate.";
            gameMessageElem.textContent = message;
        } else {
            let message = gameState.currentPlayer === PlayerColor.WHITE ? 'White to move' : 'Black to move';
            if (gameState.isCheck) {
                message += ` - Check!`;
            }
            gameMessageElem.textContent = message;
        }
    }
}

function resetGame() {
    stopTimer();
    // Clean up promotion UI if it's open
    const overlay = document.getElementById('promotion-overlay');
    if (overlay) overlay.remove();
    initializeBoardData();
    
    gameState.currentPlayer = PlayerColor.WHITE;
    gameState.selectedPiece = null;
    gameState.possibleMoves = [];
    gameState.turn = 0;
    gameState.player1Time = 10 * 60;
    gameState.player2Time = 10 * 60;
    gameState.lastMove = null;
    gameState.gameOver = false;
    gameState.winner = null;
    gameState.isCheck = false;
    gameState.isCheckmate = false;
    gameState.enPassantTarget = null;
    gameState.isPromoting = null;

    renderBoard();
    startTimer();
}

function handleResign() {
    if (!gameState.gameOver) {
        const resigningPlayer = gameState.currentPlayer;
        const winningPlayer = (resigningPlayer === PlayerColor.WHITE) ? PlayerColor.BLACK : PlayerColor.WHITE;
        gameOver(winningPlayer, `${resigningPlayer.charAt(0).toUpperCase() + resigningPlayer.slice(1)} resigned`);
        console.log(`${resigningPlayer.charAt(0).toUpperCase() + resigningPlayer.slice(1)} resigned. ${winningPlayer.charAt(0).toUpperCase() + winningPlayer.slice(1)} wins!`);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('reset-btn')?.addEventListener('click', resetGame);
    document.getElementById('resign-btn')?.addEventListener('click', handleResign);

    initializeBoardData();
    renderBoard();
    resetGame();
});