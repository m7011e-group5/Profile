const amqp = require('amqplib');

let connection;
let channel;

const QUEUE = "recommendation_updates";

//establish the connection
async function connectRabbitMQ() {
    connection = await amqp.connect(process.env.RABBITMQ_URL);

    channel = await connection.createConfirmChannel();

    await channel.assertQueue(QUEUE, {
        durable: true
    });

    console.log("profile-service Connected to rabbitmq");
}

//sends messages
async function publishEvent(event) {
    if (!channel) {
        throw new Error("RabbitMQ is not connected");
    }

    channel.sendToQueue(
        QUEUE,
        Buffer.from(JSON.stringify(event)),
        { persistent: true }
    );

    await channel.waitForConfirms();

    console.log("profile Event published:", event);
}

module.exports = {
    connectRabbitMQ,
    publishEvent
};