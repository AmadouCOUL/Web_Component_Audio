export default class AudioVisualizer extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.visualizer = null;
        this.isButterchurnActive = false;
        this.isPaused = false;
    }

    
     // Ajouter un écouteur pour redimensionner le canvas si la fenêtre change.
     
    connectedCallback() {
        this.shadowRoot.innerHTML = `
        <style>
            :host {
                display: block; width: 100%; height: 100%;
                background: #000; position: relative; overflow: hidden;
            }
            canvas { width: 100%; height: 100%; display: block; }
            .loader {
                position: absolute; top: 50%; left: 50%;
                transform: translate(-50%, -50%);
                color: #00c6ff; font-family: sans-serif; font-size: 14px;
                text-transform: uppercase; letter-spacing: 2px;
                background: rgba(0,0,0,0.6); padding: 10px 20px;
                border-radius: 20px; backdrop-filter: blur(5px); z-index: 100;
            }
        </style>
        <canvas></canvas>
        <div class="loader" id="msg">Visualizer Ready</div>
        `;
        this.canvas = this.shadowRoot.querySelector('canvas');
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    /**
     * Charge dynamiquement la librairie Butterchurn et lance le moteur graphique.
     * Cette fonction est lourde, elle n'est appelée que lors du premier Play.
     * @param {AnalyserNode} analyserNode 
     * @param {AudioContext} audioContext 
     */
    async initButterchurn(analyserNode, audioContext) {
        if (this.isButterchurnActive) return;

        this.analyser = analyserNode;
        this.analyser.fftSize = 2048; 

        const width = this.clientWidth || window.innerWidth;
        const height = this.clientHeight || window.innerHeight;
        this.canvas.width = width;
        this.canvas.height = height;

        try {
            this.shadowRoot.querySelector('#msg').innerText = "Starting Engine...";
            
            const butterchurn = await import('https://esm.sh/butterchurn');
            const butterchurnPresets = await import('https://esm.sh/butterchurn-presets');

            const visualizerEngine = butterchurn.default || butterchurn;
            const presetsEngine = butterchurnPresets.default || butterchurnPresets;

            this.visualizer = visualizerEngine.createVisualizer(audioContext, this.canvas, {
                width: width, height: height,
                pixelRatio: window.devicePixelRatio || 1, textureRatio: 1,
            });

            this.visualizer.connectAudio(analyserNode);

            const presets = presetsEngine.getPresets();
            const presetKeys = Object.keys(presets);
            const randomPreset = presetKeys[Math.floor(Math.random() * presetKeys.length)];
            this.visualizer.loadPreset(presets[randomPreset], 1.0);

            this.isButterchurnActive = true;
            this.shadowRoot.querySelector('#msg').style.display = 'none';
            this.renderLoop();

        } catch (e) {
            console.error("Erreur Butterchurn:", e);
        }
    }

    // ici je mets une boucle d'animation qui dessine le visualiseur sur le canvas tant que ce n'est pas en pause.
     
    renderLoop() {
        if (!this.isButterchurnActive || this.isPaused) return;
        requestAnimationFrame(() => this.renderLoop());
        if (this.visualizer) this.visualizer.render();
    }

    // Adapte la taille du canvas interne à la taille de l'écran.
    resize() {
        if (this.canvas) {
            const w = this.clientWidth || window.innerWidth;
            const h = this.clientHeight || window.innerHeight;
            this.canvas.width = w;
            this.canvas.height = h;
            if (this.visualizer) this.visualizer.setRendererSize(w, h);
        }
    }

    //Met en pause le rendu graphique pour économiser le CPU/GPU.
    pauseAnimation() { this.isPaused = true; }

    // Relance le rendu graphique.
         resumeAnimation() {
        if(this.isPaused) {
            this.isPaused = false;
            if(this.isButterchurnActive) this.renderLoop();
        }
    }
}

if (!customElements.get('audio-visualizer')) customElements.define('audio-visualizer', AudioVisualizer);