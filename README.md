Ce projet est un lecteur audio modulaire  basé sur les **Web Components** natifs et l'**API Web Audio**. 
Il intègre:

**audio-balance**
               Ce composant est un bouton rotatif (Knob) qui sert à gérer la Balance Stéréo (envoyer le son vers l'oreille gauche ou droite).

**audio-visualizer**

               -il gère l'arrière-plan animé réactif à la musique. Il agit comme un écran de projection pour le moteur de visualisation.
               -J'ai utiliser Butterchurn qui me permet d'avoir des rendus qui réagissent parfaitement aux fréquences audio.

               -J'utilise un import dynamique (Lazy Loading), le moteur graphique ne se télécharge que lorsque l'utilisateur clique sur PLAY.
               -je récupère les données de fréquence via l'API Web Audio et je demande au moteur de dessiner la réaction correspondante.

**audio-progress**

                -il gère la duréé de la musique. Il permet à l'utilisateur de visualiser la progression et de naviguer précisément dans le morceau.

                -En temps normal, la barre obéit à la musique, mais quand l'utilisateur touche la barre (événement `input`), je coupe la liaison automatique. L'utilisateur prend le contrôle total pour glisser le curseur sans que la lecture en cours n'interfère et au relâchement (événement `change`), je renvoie la nouvelle position au lecteur audio et je rétablis la liaison automatique.

                -il ne sait pas jouer de la musique. Il reçoit juste une référence via `setAudioElement()` et s'occupe uniquement de l'affichage temporel. 

**audio-equalizer**

                -il transforme le lecteur en table de mixage. Il permet de sculpter le son sur 10 bandes de fréquences distinctes,

                -J'ai intégré une mémoire de configurations (Rock, Jazz, Pop, Bass Boost).Lorsque l'utilisateur change de preset j'utilise `setTargetAtTime` de l'API Web Audio pour créer une transition entre les réglages.

                -Comme les autres composants, l'égaliseur ne crée pas le son. Il reçoit une série de les filtres audio depuis le lecteur principal et se contente de les piloter.

**audioplayer**        

               -il orchestre tout, c'est lui qui instancie tous les autres composants (Equalizeur, Balance, Visualizer, progress)

               -drag and drop d'une musique au choix, le lecteur est utilisable avec votre  musique. j'ai programmé des écouteurs d'événements sur toute la fenêtre (`dragover`, `drop`). Lorsqu'un fichier est relâché, je crée dynamiquement un `Blob URL` pour remplacer la source audio à la volée, sans rechargement de page.
            
               -C'est ici que réside le bouton de Volume. Pour assurer une symétrie parfaite avec le bouton Balance, j'applique la même logique de redimensionnement (`scale(0.5)`) sur un sprite haute résolution.        