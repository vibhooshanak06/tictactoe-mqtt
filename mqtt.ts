import mqtt from 'mqtt';

let client: any = null;

export const connectMQTT = (onMessage: any) => {
  client = mqtt.connect('wss://broker.hivemq.com:8884/mqtt');

  client.on('connect', () => {
    client.subscribe('tictactoe/game1/state');
    client.subscribe('tictactoe/game1/status');
  });

  client.on('message', (topic: string, message: any) => {
    onMessage(topic, message.toString());
  });
};

export const sendMove = (pos: number) => {
  client.publish('tictactoe/game1/move', pos.toString());
};

export const resetGame = () => {
  client.publish('tictactoe/game1/move', "RESET");
};

export const setMode = (mode: string) => {
  client.publish('tictactoe/game1/mode', mode);
};