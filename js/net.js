/* ============================================================
   IRON FIST — Zero-Server Global P2P Multiplayer (WebRTC)
   Uses PeerJS free public cloud signaling + Google STUN for
   1-click Room Codes / Invite Links globally with NO server!
   Includes a Manual SDP Copy/Paste fallback (100% serverless).
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  var ROOM_PREFIX = 'ironfist-p2p-';
  var CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  };

  function makeCode() {
    var s = '';
    for (var i = 0; i < 5; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)];
    return s;
  }

  function normalizeCode(raw) {
    return (raw || '').toUpperCase().replace(/^IF-/, '').replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  // Tiny base64url JSON encode/decode for manual SDP fallback
  function encSDP(obj) {
    var json = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decSDP(str) {
    var b = (str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    return JSON.parse(decodeURIComponent(escape(atob(b))));
  }

  var net = {
    active: false,
    role: null, // 'host' | 'guest'
    transport: null, // 'peerjs' | 'manual'
    roomCode: '',
    peer: null,
    conn: null,
    pc: null,
    dc: null,
    pingMs: 0,
    pingTimer: null,
    status: 'idle', // idle, waiting, connecting, connected, error, closed
    statusMsg: '',
    handlers: {},

    on: function (event, fn) {
      this.handlers[event] = fn;
    },
    emit: function (event, data) {
      if (this.handlers[event]) this.handlers[event](data);
    },
    setStatus: function (st, msg) {
      this.status = st;
      this.statusMsg = msg || '';
      this.emit('status', { status: st, msg: this.statusMsg, role: this.role, code: this.roomCode, ping: this.pingMs });
    },

    isConnected: function () {
      return this.active && this.status === 'connected';
    },

    isHost: function () {
      return this.active && this.role === 'host';
    },

    isGuest: function () {
      return this.active && this.role === 'guest';
    },

    send: function (obj) {
      if (!this.isConnected()) return;
      try {
        if (this.transport === 'peerjs' && this.conn && this.conn.open) {
          this.conn.send(obj);
        } else if (this.transport === 'manual' && this.dc && this.dc.readyState === 'open') {
          this.dc.send(JSON.stringify(obj));
        }
      } catch (e) {}
    },

    startPing: function () {
      this.stopPing();
      var self = this;
      this.pingTimer = setInterval(function () {
        if (!self.isConnected()) return;
        self.send({ t: 'ping', ts: performance.now() });
      }, 1500);
    },

    stopPing: function () {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    },

    handleData: function (msg) {
      if (!msg || !msg.t) return;
      if (msg.t === 'ping') {
        this.send({ t: 'pong', ts: msg.ts });
        return;
      }
      if (msg.t === 'pong') {
        this.pingMs = Math.max(1, Math.round(performance.now() - msg.ts));
        this.emit('ping', this.pingMs);
        return;
      }
      this.emit('msg', msg);
    },

    disconnect: function (silent) {
      this.stopPing();
      this.active = false;
      this.role = null;
      this.transport = null;
      this.roomCode = '';
      this.pingMs = 0;
      try { if (this.conn) this.conn.close(); } catch (e) {}
      try { if (this.peer) this.peer.destroy(); } catch (e) {}
      try { if (this.dc) this.dc.close(); } catch (e) {}
      try { if (this.pc) this.pc.close(); } catch (e) {}
      this.conn = null;
      this.peer = null;
      this.dc = null;
      this.pc = null;
      if (!silent) this.setStatus('idle', '');
    },

    // ==================== MODE 1: PeerJS Global Room Code ====================
    ensurePeerJS: function (cb) {
      if (window.Peer) return cb(true);
      this.setStatus('connecting', 'Loading global P2P relay…');
      var s = document.createElement('script');
      s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
      s.async = true;
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; cb(false); }
      }, 7500);
      s.onload = function () {
        if (!done) { done = true; clearTimeout(timer); cb(!!window.Peer); }
      };
      s.onerror = function () {
        if (!done) { done = true; clearTimeout(timer); cb(false); }
      };
      document.head.appendChild(s);
    },

    hostRoom: function () {
      var self = this;
      this.disconnect(true);
      this.role = 'host';
      this.transport = 'peerjs';
      this.roomCode = makeCode();
      this.ensurePeerJS(function (ok) {
        if (!ok) {
          self.setStatus('error', 'Could not reach global relay. Try the Direct Code tab (works offline / behind firewalls).');
          return;
        }
        var peerId = ROOM_PREFIX + self.roomCode;
        self.setStatus('connecting', 'Opening global room IF-' + self.roomCode + '…');
        try {
          self.peer = new window.Peer(peerId, { config: ICE_CONFIG, debug: 0 });
        } catch (e) {
          self.setStatus('error', 'Failed to initialize WebRTC peer.');
          return;
        }
        self.peer.on('open', function () {
          self.active = true;
          self.setStatus('waiting', 'Room IF-' + self.roomCode + ' ready! Share the code or link with your friend.');
        });
        self.peer.on('connection', function (conn) {
          if (self.conn && self.conn.open) {
            try { conn.close(); } catch (e) {}
            return;
          }
          self.conn = conn;
          self.bindPeerConn(conn);
        });
        self.peer.on('error', function (err) {
          if (err && err.type === 'unavailable-id') {
            self.hostRoom(); // retry new code
          } else {
            self.setStatus('error', 'Relay error: ' + (err && err.type ? err.type : 'connection failed'));
          }
        });
      });
    },

    joinRoom: function (rawCode) {
      var self = this;
      var code = normalizeCode(rawCode);
      if (code.length < 4) {
        this.setStatus('error', 'Enter a valid room code (e.g. IF-K7Q4M).');
        return;
      }
      this.disconnect(true);
      this.role = 'guest';
      this.transport = 'peerjs';
      this.roomCode = code;
      this.ensurePeerJS(function (ok) {
        if (!ok) {
          self.setStatus('error', 'Could not reach global relay. Try the Direct Code tab.');
          return;
        }
        self.setStatus('connecting', 'Connecting to room IF-' + code + '…');
        try {
          self.peer = new window.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
        } catch (e) {
          self.setStatus('error', 'Failed to initialize WebRTC peer.');
          return;
        }
        self.peer.on('open', function () {
          self.active = true;
          var conn = self.peer.connect(ROOM_PREFIX + code, { reliable: true, serialization: 'json' });
          self.conn = conn;
          self.bindPeerConn(conn);
        });
        self.peer.on('error', function (err) {
          var t = err && err.type ? err.type : 'failed';
          if (t === 'peer-unavailable') {
            self.setStatus('error', 'Room IF-' + code + ' not found. Check the code or make sure Host is waiting.');
          } else {
            self.setStatus('error', 'Connection error: ' + t);
          }
        });
      });
    },

    bindPeerConn: function (conn) {
      var self = this;
      conn.on('open', function () {
        self.active = true;
        self.setStatus('connected', 'Connected P2P! Ready to pick fighters.');
        self.startPing();
        self.emit('connected', { role: self.role, code: self.roomCode });
      });
      conn.on('data', function (data) {
        self.handleData(data);
      });
      conn.on('close', function () {
        self.stopPing();
        if (self.active) {
          self.active = false;
          self.setStatus('closed', 'Opponent disconnected.');
          self.emit('disconnected', {});
        }
      });
      conn.on('error', function () {
        self.setStatus('error', 'Data channel error.');
      });
    },

    // ==================== MODE 2: 100% Serverless Manual WebRTC SDP ====================
    waitIceComplete: function (pc, cb) {
      if (pc.iceGatheringState === 'complete') return cb();
      var done = false;
      var finish = function () {
        if (!done) { done = true; cb(); }
      };
      var timer = setTimeout(finish, 3500);
      pc.onicegatheringstatechange = function () {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer);
          finish();
        }
      };
    },

    bindDataChannel: function (dc) {
      var self = this;
      this.dc = dc;
      dc.onopen = function () {
        self.active = true;
        self.setStatus('connected', 'Direct P2P Connected!');
        self.startPing();
        self.emit('connected', { role: self.role, code: 'DIRECT' });
      };
      dc.onmessage = function (ev) {
        try { self.handleData(JSON.parse(ev.data)); } catch (e) {}
      };
      dc.onclose = function () {
        self.stopPing();
        if (self.active) {
          self.active = false;
          self.setStatus('closed', 'Opponent disconnected.');
          self.emit('disconnected', {});
        }
      };
    },

    manualCreateOffer: function (cb) {
      var self = this;
      this.disconnect(true);
      this.role = 'host';
      this.transport = 'manual';
      this.roomCode = 'DIRECT';
      this.setStatus('connecting', 'Creating direct WebRTC invite code…');
      try {
        var pc = new RTCPeerConnection(ICE_CONFIG);
        this.pc = pc;
        var dc = pc.createDataChannel('ironfist', { ordered: true });
        this.bindDataChannel(dc);
        pc.createOffer().then(function (offer) {
          return pc.setLocalDescription(offer);
        }).then(function () {
          self.waitIceComplete(pc, function () {
            var code = encSDP({ s: pc.localDescription });
            self.setStatus('waiting', 'Send Invite Code to your friend, then paste their Reply Code below.');
            cb(null, code);
          });
        }).catch(function (err) {
          self.setStatus('error', 'Offer failed: ' + err.message);
          cb(err);
        });
      } catch (e) {
        this.setStatus('error', 'WebRTC not supported in this browser.');
        cb(e);
      }
    },

    manualAcceptOffer: function (offerStr, cb) {
      var self = this;
      var parsed;
      try {
        parsed = decSDP(offerStr);
        if (!parsed || !parsed.s) throw new Error('Invalid code');
      } catch (e) {
        this.setStatus('error', 'Invalid Invite Code. Please copy the entire text.');
        return cb(e);
      }
      this.disconnect(true);
      this.role = 'guest';
      this.transport = 'manual';
      this.roomCode = 'DIRECT';
      this.setStatus('connecting', 'Generating reply code…');
      try {
        var pc = new RTCPeerConnection(ICE_CONFIG);
        this.pc = pc;
        pc.ondatachannel = function (ev) {
          self.bindDataChannel(ev.channel);
        };
        pc.setRemoteDescription(new RTCSessionDescription(parsed.s)).then(function () {
          return pc.createAnswer();
        }).then(function (answer) {
          return pc.setLocalDescription(answer);
        }).then(function () {
          self.waitIceComplete(pc, function () {
            var code = encSDP({ s: pc.localDescription });
            self.setStatus('waiting', 'Send Reply Code back to Host to complete connection!');
            cb(null, code);
          });
        }).catch(function (err) {
          self.setStatus('error', 'Answer failed: ' + err.message);
          cb(err);
        });
      } catch (e) {
        this.setStatus('error', 'WebRTC failed: ' + e.message);
        cb(e);
      }
    },

    manualApplyAnswer: function (answerStr) {
      if (!this.pc || this.role !== 'host') {
        this.setStatus('error', 'Create an Invite Code first.');
        return false;
      }
      try {
        var parsed = decSDP(answerStr);
        if (!parsed || !parsed.s) throw new Error('Invalid');
        this.pc.setRemoteDescription(new RTCSessionDescription(parsed.s));
        this.setStatus('connecting', 'Finalizing direct P2P link…');
        return true;
      } catch (e) {
        this.setStatus('error', 'Invalid Reply Code. Please copy the full text.');
        return false;
      }
    },

    buildInviteLink: function () {
      var base = location.origin + location.pathname;
      if (location.protocol === 'file:') return 'Room code: IF-' + this.roomCode;
      return base + '?room=IF-' + this.roomCode;
    }
  };

  IF.Net = net;
})(window.IronFist);
