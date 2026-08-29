const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

let queue = [];

app.get('/matchmaking', (req, res) => {
    res.send('FIFA Matchmaking Server is Online.');
});

app.post('/matchmaking', (req, res) => {
    const playerData = req.body;
    // Use the actual Team ID as the Player ID
    const playerId = playerData.homeTeam || `Player_${Math.floor(Math.random() * 999)}`;
    
    console.log(`📥 Player Joined: ${playerId} (Team ID: ${playerData.homeTeam})`);

    if (queue.length > 0) {
        const opponent = queue.shift();
        clearTimeout(opponent.timeout);

        console.log(`✅ MATCH FOUND: ${playerId} vs ${opponent.id}`);

        // Response to current player
        res.json({
            matchFound: true,
            opponent: {
                homeTeam: opponent.data.homeTeam,
                homeSquad: opponent.data.homeSquad,
                playerId: opponent.id
            }
        });

        // Response to waiting player
        opponent.res.json({
            matchFound: true,
            opponent: {
                homeTeam: playerData.homeTeam,
                homeSquad: playerData.homeSquad,
                playerId: playerId
            }
        });
        return;
    }

    const playerContext = { id: playerId, data: playerData, res: res };
    playerContext.timeout = setTimeout(() => {
        const index = queue.indexOf(playerContext);
        if (index > -1) {
            queue.splice(index, 1);
            res.json({ matchFound: false, message: 'Timeout' });
        }
    }, 30000);

    queue.push(playerContext);
});

app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server running on port ${PORT}`));