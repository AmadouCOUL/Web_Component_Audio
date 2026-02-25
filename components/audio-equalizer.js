export default class AudioEqualizer extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.filters = [];
        this.active = true;
        this.initialized = false;
        // Presets de fréquences (dB)
        this.presets = {
            'flat': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            'rock': [4, 3, 2, 0, -2, -2, 0, 2, 3, 4],
            'jazz': [3, 2, 0, -2, -2, 0, 0, 2, 3, 4],
            'pop': [-2, -1, 0, 2, 4, 4, 2, 0, -1, -2],
            'bass-boost': [6, 5, 3, 0, 0, 0, 0, 0, 0, 0]
        };
    }

    /**
     * Génère l'HTML pour les 10 sliders et le menu déroulant des presets.
     * Utilise map() pour générer les curseurs dynamiquement.
     */
    connectedCallback() {
        if (this.initialized) return;
        this.initialized = true;

        this.shadowRoot.innerHTML = `
        <style>
            :host {
                display: block; background: linear-gradient(180deg, #1e1e24 0%, #121214 100%);
                padding: 20px; border-radius: 12px; border: 1px solid #333;
                box-shadow: 0 10px 30px rgba(0,0,0,0.5); color: #eee;
                font-family: sans-serif; margin-top: 10px; width: 100%; max-width: 800px;
            }
            .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #333; padding-bottom: 5px; }
            .title { font-weight: 800; color: #00c6ff; font-size: 14px; letter-spacing: 1px; }
            .sliders-container { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 5px; }
            .band { display: flex; flex-direction: column; align-items: center; width: 40px; }
            .freq-label { font-size: 9px; color: #888; margin-top: 10px; font-weight: bold; }
            select { background: #000; color: #00c6ff; border: 1px solid #333; border-radius: 4px; padding: 5px; cursor: pointer; }
        </style>

        <div class="header">
            <div class="title">EQ-10 STUDIO</div>
            <div style="display:flex; gap:15px; align-items:center;">
                <select id="presetSelect">
                    <option value="flat">Flat</option>
                    <option value="rock">Rock</option>
                    <option value="jazz">Jazz</option>
                    <option value="pop">Pop</option>
                    <option value="bass-boost">Bass Boost</option>
                </select>
                <webaudio-switch id="bypassSwitch" value="1" width="32" height="32" tooltip="Active/Bypass"></webaudio-switch>
            </div>
        </div>

        <div class="sliders-container">
            ${[32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].map((freq, index) => `
                <div class="band">
                    <webaudio-slider id="eq-${index}" src="components/knobs/vsliderbody.png" 
                        value="0" min="-12" max="12" step="1" width="24" height="128" direction="vert"
                        tooltip="${freq}Hz: %s dB"></webaudio-slider>
                    <div class="freq-label">${freq < 1000 ? freq : (freq/1000) + 'k'}</div>
                </div>
            `).join('')}
        </div>
        `;

        setTimeout(() => this.attachEvents(), 100);
    }

    /**
     * Ajoute les écouteurs d'événements :
     * 1. Sur chaque slider pour modifier le gain du filtre correspondant.
     * 2. Sur le menu select pour charger les presets.
     * 3. Sur le switch Bypass pour activer/désactiver l'EQ.
     */
    attachEvents() {
        const sliders = this.shadowRoot.querySelectorAll('webaudio-slider');
        
        // Input manuel
        sliders.forEach((slider, index) => {
            slider.addEventListener('input', (e) => {
                if(this.filters[index] && this.active) {
                    this.filters[index].gain.value = parseFloat(e.target.value);
                }
            });
        });

        // Presets
        this.shadowRoot.querySelector('#presetSelect').addEventListener('change', (e) => {
            const gains = this.presets[e.target.value];
            if(gains) {
                sliders.forEach((slider, index) => {
                    slider.value = gains[index];
                    if(this.filters[index] && this.active) {
                        this.filters[index].gain.setTargetAtTime(gains[index], 0, 0.2);
                    }
                });
            }
        });

        // Bypass
        this.shadowRoot.querySelector('#bypassSwitch').addEventListener('change', (e) => {
            this.active = e.target.value == 1;
            this.filters.forEach((filter, index) => {
                const target = this.active ? parseFloat(sliders[index].value) : 0;
                filter.gain.setTargetAtTime(target, 0, 0.1);
            });
            this.shadowRoot.querySelector('.sliders-container').style.opacity = this.active ? "1" : "0.3";
        });
    }

    /**
     * Reçoit la liste des filtres audio (BiquadFilterNode) créés par le lecteur principal.
     */
    setFilters(filters) { 
        this.filters = filters; 
    }
}

if (!customElements.get('audio-equalizer')) customElements.define('audio-equalizer', AudioEqualizer);