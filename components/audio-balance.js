export default class AudioBalance extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }

    
    // Interface du contrôle de balance gauche/droite.
    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>
                :host { 
                    display: flex; flex-direction: column; align-items: center; 
                    min-width: 60px;
                }
                .label { 
                    font-size: 10px; color: #aaa; margin-bottom: 0px; 
                    text-transform: uppercase; font-family: sans-serif; 
                }
                
                #balanceKnob {
                    width: 128px;
                    height: 128px;
                    transform: scale(0.5);
                    transform-origin: center center;
                    display: block;
                    overflow: hidden;
                    margin: -32px 0; 
                }
            </style>
            
            <div class="label">Balance</div>
            
            <webaudio-knob 
                id="balanceKnob" 
                src="components/knobs/bal_100.png" 
                value="0" min="-1" max="1" step="0.1" 
                width="128" height="128" sprites="100" 
                tooltip="Balance: %s">
            </webaudio-knob>
        `;

        this.knob = this.shadowRoot.querySelector('#balanceKnob');
        this.knob.addEventListener('input', (e) => {
            if (this.pannerNode) this.pannerNode.pan.value = parseFloat(e.target.value);
        });
    }

// Reçoit le PannerNode de l'API Web Audio depuis audio-player.js
setNode(pannerNode) { 
    this.pannerNode = pannerNode; 
}
}

if (!customElements.get('audio-balance')) customElements.define('audio-balance', AudioBalance);