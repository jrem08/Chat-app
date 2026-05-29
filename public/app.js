const socket = io();
let currentPrivateChatId = null; // null = Chat Grupal General

// Registrar el usuario en el sistema
function register() {
    const usernameInput = document.getElementById('username-input');
    const username = usernameInput.value.trim();
    
    if (!username) {
        alert('Por favor, ingresa un alias válido.');
        return;
    }
    
    socket.emit('register-user', username);
    
    // Cambiar de pantalla
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('chat-screen').style.display = 'flex';
    
    // Escuchar el Enter en el input de mensajes una vez logueado
    document.getElementById('message-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') sendMessage();
    });
}

// Enviar un mensaje (Grupal o Privado)
function sendMessage() {
    const input = document.getElementById('message-input');
    const text = input.value.trim();
    if (!text) return;

    if (currentPrivateChatId) {
        // Enviar de forma privada
        socket.emit('send-private-message', { toSocketId: currentPrivateChatId, messageText: text });
        appendMessage(`[Tú para Privado]: ${text}`, 'my-message');
    } else {
        // Enviar al grupo general
        socket.emit('send-group-message', text);
    }
    input.value = '';
}

// Agregar mensaje en la caja de texto
function appendMessage(msg, className = '') {
    const messagesDiv = document.getElementById('messages');
    const msgPara = document.createElement('p');
    msgPara.className = className;
    msgPara.textContent = msg;
    messagesDiv.appendChild(msgPara);
    
    // Auto-scroll hacia abajo para ver el último mensaje
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Cambiar la vista a un chat privado
function startPrivateChat(id, name) {
    currentPrivateChatId = id;
    document.getElementById('chat-title').textContent = `🔒 Chat Privado con: ${name}`;
    document.getElementById('messages').innerHTML = `<div class="system-notice">--- Iniciaste un chat privado con ${name} ---</div>`;
}

// --- Escuchas de Eventos de Socket.IO ---

// Recibir mensajes grupales
socket.on('group-message', (data) => {
    if (!currentPrivateChatId) { // Solo mostrar si el usuario está viendo el chat grupal
        const className = data.user === 'Sistema' ? 'system-notice' : '';
        appendMessage(`${data.user}: ${data.text}`, className);
    }
});

// Recibir mensajes privados
socket.on('private-message', (data) => {
    if (currentPrivateChatId === data.fromId) {
        // Si el usuario ya tiene abierta la ventana de chat con esa persona
        appendMessage(`[Privado] ${data.user}: ${data.text}`, 'private-received');
    } else {
        // Alerta o notificación visual si está en el chat general u otra conversación
        alert(`📩 Has recibido un mensaje privado de ${data.user}. Haz clic en su nombre en la lista lateral para leerlo.`);
    }
});

// Actualizar dinámicamente la lista de usuarios conectados
socket.on('update-user-list', (usersArray) => {
    const list = document.getElementById('user-list');
    list.innerHTML = '';
    
    // Botón permanente para regresar al chat grupal
    const groupLi = document.createElement('li');
    groupLi.innerHTML = '<strong>🔊 [Ir al Chat Grupal]</strong>';
    groupLi.className = 'group-channel-btn';
    groupLi.onclick = () => {
        currentPrivateChatId = null;
        document.getElementById('chat-title').textContent = "💬 Chat Grupal General";
        document.getElementById('messages').innerHTML = `<div class="system-notice">--- Volviste al Chat General ---</div>`;
    };
    list.appendChild(groupLi);

    // Listar el resto de usuarios
    usersArray.forEach(user => {
        if (user.id !== socket.id) { // Evitar listarse a uno mismo
            const li = document.createElement('li');
            li.className = 'user-item';
            li.textContent = `🟢 ${user.name}`;
            li.onclick = () => startPrivateChat(user.id, user.name);
            list.appendChild(li);
        }
    });
});