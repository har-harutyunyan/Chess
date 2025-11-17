document.addEventListener('DOMContentLoaded', () => {
    const playNowBtn = document.getElementById('play-now-btn');
    const mainMenu = document.getElementById('main-menu');
    const gameSetup = document.getElementById('game-setup');
    const startGameBtn = document.getElementById('start-game-btn');
    const playerName1Input = document.getElementById('playerName1');
    const playerName1Label = document.querySelector('label[for="playerName1"]');
    const playerName2Input = document.getElementById('playerName2');
    const player2NameInputContainer = document.getElementById('player2-name-input-container');

    const messageBox = document.getElementById('message-box');
    const messageText = document.getElementById('message-text');
    const messageOkBtn = document.getElementById('message-ok-btn');

    function showMessage(message) {
        messageText.textContent = message;
        messageBox.classList.remove('hidden');
    }

    function hideMessage() {
        messageBox.classList.add('hidden');
    }

    messageOkBtn.addEventListener('click', hideMessage);

    gameSetup.classList.add('hidden');
    player2NameInputContainer.classList.remove('hidden');
    playerName1Label.textContent = 'First player (White):';
    playerName1Input.placeholder = "Enter first player's name";

    playNowBtn.addEventListener('click', () => {
        mainMenu.classList.add('hidden');
        gameSetup.classList.remove('hidden');
    });

    startGameBtn.addEventListener('click', () => {
        const playerName1 = playerName1Input.value.trim();
        const playerName2 = playerName2Input.value.trim();

        if (playerName1 === '') {
            showMessage("Please enter first player's name.");
            return;
        }

        if (playerName2 === '') {
            showMessage("Please enter second player's name.");
            return;
        }

        if (playerName1 === playerName2) {
            showMessage("Players cannot have the same name.");
            return;
        }

        console.log("Starting friend vs friend game");
        console.log("Player 1 (White):", playerName1);
        console.log("Player 2 (Black):", playerName2);

        window.location.href = `Chess.html?mode=friend&p1=${encodeURIComponent(playerName1)}&p2=${encodeURIComponent(playerName2)}`;
    });
});
