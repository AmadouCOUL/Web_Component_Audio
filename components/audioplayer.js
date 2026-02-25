import './audio-balance.js';
import './audio-equalizer.js';
import './audio-visualizer.js';
import './audio-progress.js';

class AudioPlayer extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.audioContext = null;
        this.initialized = false;
    }

    /**
     * Initialisation. Récupère l'attribut 'src' et lance le rendu graphique.
     * Attend un court instant avant de définir les listeners pour s'assurer que le DOM est prêt.
     */
    connectedCallback() {
        if (this.initialized) return;
        this.initialized = true;

        this.src = this.getAttribute('src');
        this.render();

        setTimeout(() => {
            this.defineListeners();
            this.setupDragAndDrop();
        }, 150);
    }

    /**
     * Construit le DOM principal : Lecteur, Visualiseur en fond, Zone de contrôles en bas.
     * Inclut le CSS pour la mise en page et les styles des boutons.
     */
    render() {
        this.shadowRoot.innerHTML = `
        <style>
            :host {
                display: flex; flex-direction: column; position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                width: 100vw; height: 100vh; background: #111;
                font-family: 'Segoe UI', sans-serif; overflow: hidden;
            }
            .visualizer-area { position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 0; }
            audio-visualizer { width: 100%; height: 100%; }
            .controls-area {
                position: absolute; bottom: 0; left: 0; width: 100%;
                background: rgba(15, 15, 20, 0.9); backdrop-filter: blur(20px);
                border-top: 1px solid rgba(255,255,255,0.1); padding: 15px 0;
                display: flex; flex-direction: column; gap: 10px; z-index: 10;
                box-shadow: 0 -10px 40px rgba(0,0,0,0.5); transition: background 0.3s;
            }
            :host(.dragging) .controls-area {
                background: rgba(0, 198, 255, 0.2); border-top: 2px solid #00c6ff;
            }
            .main-row { display: flex; justify-content: center; gap: 40px; align-items: center; }
            .btn-group { display: flex; gap: 10px; align-items: center; }
            .btn-main {
                background: linear-gradient(135deg, #00c6ff, #0072ff); border: none; color: white;
                padding: 12px 30px; border-radius: 30px; font-weight: bold; cursor: pointer;
                box-shadow: 0 0 15px rgba(0, 114, 255, 0.4); transition: transform 0.1s; font-size: 14px;
            }
            .btn-main:active { transform: scale(0.95); }
            .btn-skip {
                background: rgba(255,255,255,0.1); border: 1px solid #444; color: #ccc;
                width: 40px; height: 40px; border-radius: 50%; font-size: 10px; font-weight: bold;
                cursor: pointer; transition: all 0.2s;
            }
            .btn-skip:hover { background: rgba(0, 198, 255, 0.2); border-color: #00c6ff; color: white; }
            .knob-wrapper { display: flex; flex-direction: column; align-items: center; min-width: 60px; }
            .label { font-size: 10px; color: #888; text-transform: uppercase; margin-bottom: 8px; font-weight:bold; }
            
            .volume-knob-container {
                width: 64px; height: 64px; display: flex; align-items: center; justify-content: center;
            }

            .eq-wrapper { display: flex; justify-content: center; padding-bottom: 10px; margin-top: 5px; }
        </style>

        <audio id="myplayer" src="${this.src}" crossorigin="anonymous"></audio>

        <div class="visualizer-area"><audio-visualizer></audio-visualizer></div>

        <div class="controls-area">
            <audio-progress></audio-progress>
            <div class="main-row">
                <div class="knob-wrapper"><audio-balance></audio-balance></div>
                <div class="btn-group">
                    <button id="rwBtn" class="btn-skip">-5s</button>
                    <button id="playbtn" class="btn-main">PLAY</button>
                    <button id="pausebtn" class="btn-main">PAUSE</button>
                    <button id="fwBtn" class="btn-skip">+5s</button>
                </div>
                <div class="knob-wrapper">
                    <span class="label">Volume</span>
                    <div class="volume-knob-container">
                        <style>
                             #volumeKnob {
                                transform: scale(0.5); transform-origin: top center; margin-bottom: -60px; display: block;
                            }
                        </style>
                        <webaudio-knob id="volumeKnob" src="components/knobs/vol_100.png" 
                            value="1" min="0" max="1" step="0.01" 
                            width="128" height="128" sprites="100" tooltip="Volume: %s">
                        </webaudio-knob>
                    </div>
                </div>
            </div>
            <div class="eq-wrapper"><audio-equalizer></audio-equalizer></div>
        </div>
        `;
    }

    /**
     * Initialise le graphe audio (AudioContext).
     * C'est ici que tout se connecte : Source -> EQ -> Balance -> Visualizer -> Sortie.
     * Cette fonction ne se lance qu'au premier clic sur Play (contrainte navigateur).
     */
    initAudioContext() {
        if (!this.audioContext) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();

            const audioElement = this.shadowRoot.querySelector('#myplayer');
            const source = this.audioContext.createMediaElementSource(audioElement);

            const gainNode = this.audioContext.createGain();
            const pannerNode = this.audioContext.createStereoPanner();
            const analyserNode = this.audioContext.createAnalyser();

            // Création des 10 filtres EQ
            const frequencies = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
            this.filters = frequencies.map(freq => {
                const filter = this.audioContext.createBiquadFilter();
                filter.type = 'peaking';
                filter.frequency.value = freq;
                filter.Q.value = 1.4;
                return filter;
            });

            // Chaînage des filtres
            let currentNode = source;
            this.filters.forEach(filter => {
                currentNode.connect(filter);
                currentNode = filter;
            });

            // Connexion finale
            currentNode.connect(pannerNode);
            pannerNode.connect(analyserNode);
            analyserNode.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            // Envoi des nœuds aux composants enfants
            const balanceComp = this.shadowRoot.querySelector('audio-balance');
            if (balanceComp) balanceComp.setNode(pannerNode);

            this.shadowRoot.querySelector('audio-equalizer').setFilters(this.filters);
            this.shadowRoot.querySelector('audio-visualizer').initButterchurn(analyserNode, this.audioContext);

            const progressComp = this.shadowRoot.querySelector('audio-progress');
            if (progressComp) progressComp.setAudioElement(audioElement);

            this.gainNode = gainNode;
        }
    }

    /**
     * Configure les actions des boutons (Play, Pause, +/-5s, Volume).
     */
    defineListeners() {
        const audioElement = this.shadowRoot.querySelector('#myplayer');
        const playButton = this.shadowRoot.querySelector('#playbtn');
        const pauseButton = this.shadowRoot.querySelector('#pausebtn');
        const rwButton = this.shadowRoot.querySelector('#rwBtn');
        const fwButton = this.shadowRoot.querySelector('#fwBtn');
        const volumeKnob = this.shadowRoot.querySelector('#volumeKnob');
        const visualizer = this.shadowRoot.querySelector('audio-visualizer');

        if (!playButton || !pauseButton) return;

        playButton.addEventListener('click', () => {
            this.initAudioContext();
            if (this.audioContext.state === 'suspended') this.audioContext.resume();
            audioElement.play();
            if (visualizer && visualizer.resumeAnimation) visualizer.resumeAnimation();
        });

        pauseButton.addEventListener('click', () => {
            audioElement.pause();
            if (visualizer && visualizer.pauseAnimation) visualizer.pauseAnimation();
        });

        rwButton.addEventListener('click', () => {
            audioElement.currentTime = Math.max(0, audioElement.currentTime - 5);
        });

        fwButton.addEventListener('click', () => {
            audioElement.currentTime = Math.min(audioElement.duration, audioElement.currentTime + 5);
        });

        if (volumeKnob) {
            volumeKnob.addEventListener('input', (e) => {
                const v = parseFloat(e.target.value);
                if (this.gainNode && this.audioContext) {
                    this.gainNode.gain.setValueAtTime(v, this.audioContext.currentTime);
                }
                audioElement.volume = v;
            });
        }
    }

    /**
     * Active le Drag & Drop sur toute la fenêtre.
     */
    setupDragAndDrop() {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            this.addEventListener(eventName, (e) => {
                e.preventDefault(); e.stopPropagation();
            }, false);
        });

        this.addEventListener('dragover', () => this.classList.add('dragging'));
        this.addEventListener('dragleave', () => this.classList.remove('dragging'));
        this.addEventListener('drop', (e) => {
            this.classList.remove('dragging');
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('audio/')) {
                this.playFile(files[0]);
            }
        });
    }

    /**
     * Lit un fichier audio local déposé par l'utilisateur.
     */
    playFile(file) {
        const audioElement = this.shadowRoot.querySelector('#myplayer');
        const objectUrl = URL.createObjectURL(file);
        audioElement.src = objectUrl;
        this.initAudioContext();
        audioElement.play()
            .then(() => {
                const visualizer = this.shadowRoot.querySelector('audio-visualizer');
                if (visualizer && visualizer.resumeAnimation) visualizer.resumeAnimation();
            })
            .catch(err => console.error("Erreur lecture:", err));
    }
}

if (!customElements.get('my-audio-player')) customElements.define('my-audio-player', AudioPlayer);