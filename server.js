const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Queue of waiting players
let queue = [];

app.post('/matchmaking', (req, res) => {
    const playerData = req.body;
    console.log('📥 Matchmaking request from player:', playerData.playerId || 'unknown');

    // Add player to queue
    queue.push({ data: playerData, res: res });

    // If we have at least 2 players, match them
    if (queue.length >= 2) {
        const p1 = queue.shift();
        const p2 = queue.shift();

        // Send opponent data to each player
        p1.res.json({
            matchFound: true,
            opponent: {
                homeTeam: p2.data.homeTeam,
                homeSquad: p2.data.homeSquad,
                playerId: p2.data.playerId
            }
        });

        p2.res.json({
            matchFound: true,
            opponent: {
                homeTeam: p1.data.homeTeam,
                homeSquad: p1.data.homeSquad,
                playerId: p1.data.playerId
            }
        });

        console.log('✅ Matched players:', p1.data.playerId, 'and', p2.data.playerId);
        return;
    }

    // Wait for opponent (timeout after 30 seconds)
    const timeout = setTimeout(() => {
        res.json({
            matchFound: false,
            message: 'No opponent found. Please try again.'
        });
        const index = queue.findIndex(p => p.res === res);
        if (index > -1) queue.splice(index, 1);
    }, 30000);

    res.on('close', () => clearTimeout(timeout));
});

app.get('/', (req, res) => {
    res.send('Matchmaking server is running. Use POST /matchmaking');
});

app.listen(PORT, () => {
    console.log(`🚀 Matchmaking server running on port ${PORT}`);
});