const express = require('express');
const cors = require('cors');
const app = express();
// Use the port provided by the environment (like Render/Heroku) or 8080
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Queue of waiting players
let queue = [];

// NEW: Add a GET handler so you don't see "Cannot GET" in the browser
app.get('/matchmaking', (req, res) => {
    res.send('Matchmaking server is active. Please use the FIFA app to search for opponents.');
});

app.post('/matchmaking', (req, res) => {
    const playerData = req.body;
    const playerId = playerData.playerId || `Player_${Math.floor(Math.random() * 1000)}`;
    
    console.log(`📥 Request from ${playerId} (Team: ${playerData.homeTeam})`);

    // If we have someone waiting, match them immediately
    if (queue.length > 0) {
        const opponent = queue.shift();
        
        // Clear the opponent's timeout so it doesn't fire later
        clearTimeout(opponent.timeout);

        console.log(`✅ MATCH: ${playerId} vs ${opponent.id}`);

        // Send data to the player who just arrived (req/res)
        res.json({
            matchFound: true,
            opponent: {
                homeTeam: opponent.data.homeTeam,
                homeSquad: opponent.data.homeSquad,
                playerId: opponent.id
            },
            home: { // Optional: echoing back their own data for validation
                homeTeam: playerData.homeTeam,
                homeSquad: playerData.homeSquad
            }
        });

        // Send data to the player who was waiting (opponent.res)
        opponent.res.json({
            matchFound: true,
            opponent: {
                homeTeam: playerData.homeTeam,
                homeSquad: playerData.homeSquad,
                playerId: playerId
            },
            home: {
                homeTeam: opponent.data.homeTeam,
                homeSquad: opponent.data.homeSquad
            }
        });
        return;
    }

    // No one is waiting, so this player joins the queue
    const playerContext = {
        id: playerId,
        data: playerData,
        res: res,
        timeout: null
    };

    // Set a timeout to remove them from the queue if no one joins
    playerContext.timeout = setTimeout(() => {
        const index = queue.indexOf(playerContext);
        if (index > -1) {
            queue.splice(index, 1);
            console.log(`⏰ Timeout for ${playerId}`);
            res.json({
                matchFound: false,
                message: 'No opponent found within 30 seconds.'
            });
        }
    }, 30000);

    queue.push(playerContext);

    // If the connection closes (player leaves), remove them from queue
    res.on('close', () => {
        const index = queue.indexOf(playerContext);
        if (index > -1) {
            clearTimeout(playerContext.timeout);
            queue.splice(index, 1);
            console.log(`❌ ${playerId} disconnected`);
        }
    });
});

app.get('/', (req, res) => {
    res.send('FIFA Matchmaking Server is running.');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
});