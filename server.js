const env = require('./src/config/env');
const { connectDb, closeDb } = require('./src/config/db');
const app = require('./src/app');

async function startServer() {
  try {
    await connectDb();
    console.log(`Connecté à MongoDB (${env.mongodbDbName})`);

    const server = app.listen(env.port, () => {
      console.log(`Serveur démarré sur http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`Signal ${signal} reçu. Fermeture propre...`);
      server.close(async () => {
        await closeDb();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Impossible de démarrer le serveur :', error.message);
    process.exit(1);
  }
}

startServer();
