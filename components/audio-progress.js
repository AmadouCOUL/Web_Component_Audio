export default class AudioProgress extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.audioElement = null;
        this.isDragging = false; // Pour savoir si l'utilisateur est en train de glisser le curseur
    }

    /**
     * Crée l'interface : Temps actuel, Slider (input range), Durée totale.
     */
    connectedCallback() {
        this.shadowRoot.innerHTML = `
        <style>
            :host {
                display: flex; align-items: center; justify-content: center; gap: 15px;
                width: 100%; max-width: 600px; margin: 0 auto;
                font-family: 'Segoe UI', monospace; color: #00c6ff; font-size: 12px; font-weight: bold;
                padding-bottom: 10px;
            }
            .time { min-width: 45px; text-align: center; letter-spacing: 1px; }
            input[type=range] {
                -webkit-appearance: none; flex-grow: 1; background: transparent; height: 20px; cursor: pointer;
            }
            input[type=range]:focus { outline: none; }
            input[type=range]::-webkit-slider-runnable-track {
                width: 100%; height: 4px; background: #333; border-radius: 2px;
            }
            input[type=range]::-webkit-slider-thumb {
                height: 12px; width: 12px; border-radius: 50%; background: #00c6ff;
                cursor: pointer; -webkit-appearance: none; margin-top: -4px;
                box-shadow: 0 0 10px rgba(0, 198, 255, 0.8); transition: transform 0.1s;
            }
            input[type=range]::-webkit-slider-thumb:hover { transform: scale(1.5); background: #fff; }
        </style>

        <span class="time" id="currentTime">0:00</span>
        <input type="range" id="progressBar" value="0" min="0" step="0.1">
        <span class="time" id="duration">0:00</span>
        `;

        this.progressBar = this.shadowRoot.querySelector('#progressBar');
        this.currTimeDisplay = this.shadowRoot.querySelector('#currentTime');
        this.durTimeDisplay = this.shadowRoot.querySelector('#duration');

        // Gestion du drag manuel
        this.progressBar.addEventListener('input', () => {
            this.isDragging = true;
            this.currTimeDisplay.innerText = this.formatTime(this.progressBar.value);
        });

        this.progressBar.addEventListener('change', () => {
            this.isDragging = false;
            if (this.audioElement) this.audioElement.currentTime = this.progressBar.value;
        });
    }

    /**
     * Connecte ce composant à l'élément <audio> principal.
     * Écoute 'timeupdate' pour avancer la barre et 'loadedmetadata' pour la durée totale.
     * @param {HTMLAudioElement} audio - L'élément audio natif.
     */
    setAudioElement(audio) {
        this.audioElement = audio;

        const updateDuration = () => {
            const d = this.audioElement.duration;
            if(!isNaN(d)) {
                this.progressBar.max = d;
                this.durTimeDisplay.innerText = this.formatTime(d);
            }
        };

        this.audioElement.addEventListener('loadedmetadata', updateDuration);
        if (this.audioElement.readyState >= 1) updateDuration();

        this.audioElement.addEventListener('timeupdate', () => {
            if (!this.isDragging) {
                this.progressBar.value = this.audioElement.currentTime;
                this.currTimeDisplay.innerText = this.formatTime(this.audioElement.currentTime);
            }
        });
    }

    /**
     * Utilitaire : Convertit des secondes (85) en format texte (1:25).
     */
    formatTime(seconds) {
        if(isNaN(seconds)) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
}

if (!customElements.get('audio-progress')) customElements.define('audio-progress', AudioProgress);