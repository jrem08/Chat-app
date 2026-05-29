const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Servir archivos estáticos desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Almacenamiento en memoria para usuarios conectados: { socketId: username }
const users = {};

io.on('connection', (socket) => {
    console.log('Usuario conectado:', socket.id);

    // 1. Registro e Identificación de Usuario
    socket.on('register-user', (username) => {
        users[socket.id] = username;
        
        // Enviar lista actualizada de usuarios a todos
        io.emit('update-user-list', Object.entries(users).map(([id, name]) => ({ id, name })));
        
        // Notificar al chat grupal la llegada del usuario
        socket.broadcast.emit('group-message', {
            user: 'Sistema',
            text: `${username} se ha unido al chat.`
        });
    });

    // 2. Mensajes del Chat Grupal
    socket.on('send-group-message', (messageText) => {
        const username = users[socket.id] || 'Anónimo';
        io.emit('group-message', {
            user: username,
            text: messageText
        });
    });

    // 3. Mensajes del Chat Privado
    socket.on('send-private-message', ({ toSocketId, messageText }) => {
        const fromUsername = users[socket.id] || 'Anónimo';
        
        // Enviar mensaje directo usando el ID del socket destino
        socket.to(toSocketId).emit('private-message', {
            fromId: socket.id,
            user: fromUsername,
            text: messageText
        });
    });

    // 4. Gestión de la Desconexión
    socket.on('disconnect', () => {
        const username = users[socket.id];
        if (username) {
            delete users[socket.id];
            // Actualizar la lista de los usuarios que quedan
            io.emit('update-user-list', Object.entries(users).map(([id, name]) => ({ id, name })));
            // Avisar al grupo
            socket.broadcast.emit('group-message', {
                user: 'Sistema',
                text: `${username} ha dejado el chat.`
            });
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor corriendo en: http://localhost:${PORT}`);
});