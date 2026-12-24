/**
 * What every Scratch block does, in a sentence or two that a 9 year old can read. The Helper uses these to answer
 * questions, so they are written by people and always the same. Words in `backticks` are drawn as blocks.
 */
module.exports = {
    motion_movesteps: 'Moves the sprite forward, in the direction it is facing. A bigger number is a bigger step, and a ' +
        'minus number goes backward.',
    motion_turnright: 'Turns the sprite the same way the hands of a clock go. 90 is a quarter turn and 360 is all the way ' +
        'around.',
    motion_turnleft: 'Turns the sprite the opposite way to the hands of a clock. 90 is a quarter turn and 360 is all the ' +
        'way around.',
    motion_goto: 'Jumps the sprite straight to the mouse pointer, another sprite or a random place.',
    motion_gotoxy: 'Jumps the sprite straight to one exact spot. x is how far across and y is how high. The middle of the ' +
        'stage is x 0, y 0.',
    motion_glideto: 'Slides the sprite smoothly to the mouse pointer, another sprite or a random place. The next block ' +
        'waits until it gets there.',
    motion_glidesecstoxy: 'Slides the sprite smoothly to one exact spot. More seconds means slower. The next block waits ' +
        'until it gets there.',
    motion_pointindirection: 'Turns the sprite to face one way. 90 is right, -90 is left, 0 is up and 180 is down.',
    motion_pointtowards: 'Turns the sprite to face the mouse pointer or another sprite. Put `move (10) steps` after it and ' +
        'it heads that way.',
    motion_changexby: 'Moves the sprite sideways from where it is now. A plus number goes right and a minus number goes left.',
    motion_setx: 'Puts the sprite at one place across the stage and keeps its height the same. The left edge is -240 and ' +
        'the right edge is 240.',
    motion_changeyby: 'Moves the sprite up or down from where it is now. A plus number goes up and a minus number goes down.',
    motion_sety: 'Puts the sprite at one height and doesn\'t move it sideways. The bottom is -180 and the top is 180.',
    motion_ifonedgebounce: 'Checks if the sprite is touching the edge of the stage and turns it around if it is. It checks ' +
        'only when it runs, so it usually goes inside a `forever`.',
    motion_setrotationstyle: 'Decides what turning looks like. "left-right" stops the sprite from going upside down, and ' +
        '"don\'t rotate" keeps the picture still.',
    motion_xposition: 'Tells you how far across the stage the sprite is, from -240 on the left to 240 on the right.',
    motion_yposition: 'Tells you how high the sprite is, from -180 at the bottom to 180 at the top.',
    motion_direction: 'Tells you which way the sprite is facing. 90 is right, -90 is left, 0 is up and 180 is down.',

    looks_sayforsecs: 'Shows a speech bubble for a few seconds, then takes it away. The next block waits until the bubble ' +
        'is gone.',
    looks_say: 'Shows a speech bubble that stays. To make it go away, say nothing: use the same block with an empty slot.',
    looks_thinkforsecs: 'Shows a thought bubble for a few seconds, then takes it away. The next block waits until the ' +
        'bubble is gone.',
    looks_think: 'Shows a thought bubble that stays. To make it go away, use the same block with an empty slot.',
    looks_switchcostumeto: 'Changes what the sprite looks like to the costume you pick. You can see them all in the ' +
        'Costumes tab.',
    looks_nextcostume: 'Changes to the next costume in the Costumes tab, and starts over after the last one. Add a short ' +
        'wait after it to make an animation.',
    looks_switchbackdropto: 'Changes the picture behind everything. It also starts any script with `when backdrop switches ' +
        'to [backdrop1 v]` that matches.',
    looks_switchbackdroptoandwait: 'Changes the backdrop, then waits until every script that the new backdrop started has ' +
        'finished.',
    looks_nextbackdrop: 'Changes to the next backdrop, and starts over after the last one.',
    looks_changesizeby: 'Makes the sprite a bit bigger. A minus number makes it smaller.',
    looks_setsizeto: 'Sets how big the sprite is. 100 is normal, 50 is half and 200 is double.',
    looks_changeeffectby: 'Changes how the sprite looks a bit more each time it runs, like its color, or ghost to make it ' +
        'see-through.',
    looks_seteffectto: 'Sets how strong an effect is. 0 is off. Ghost at 100 makes the sprite invisible.',
    looks_cleargraphiceffects: 'Takes away every effect, so the sprite looks normal again. Clicking the green flag does ' +
        'this too.',
    looks_show: 'Makes the sprite appear. Many games use it at the start, in case the sprite was hidden last time.',
    looks_hide: 'Makes the sprite disappear. It stays hidden, even the next time you click the flag, until a `show` runs.',
    looks_gotofrontback: 'Puts the sprite in front of all the other sprites, or behind them.',
    looks_goforwardbackwardlayers: 'Moves the sprite a few layers forward or backward, so it can go in front of or behind ' +
        'other sprites.',
    looks_costumenumbername: 'Tells you the number or the name of the costume the sprite has on now.',
    looks_backdropnumbername: 'Tells you the number or the name of the backdrop you can see now. It\'s handy for checking ' +
        'which level you are on.',
    looks_size: 'Tells you how big the sprite is. 100 is normal.',

    sound_playuntildone: 'Plays a sound and waits until it is finished before the next block runs. It\'s good for music ' +
        'inside a `forever`.',
    sound_play: 'Starts a sound and goes straight to the next block, without waiting for the sound to finish.',
    sound_stopallsounds: 'Stops every sound that is playing, in every sprite.',
    sound_changeeffectby: 'Makes sounds higher or lower with pitch, or moves them between the left and right speaker.',
    sound_seteffectto: 'Sets the pitch, or which speaker the sound comes from. 0 is normal.',
    sound_cleareffects: 'Puts the pitch and the left/right speaker setting back to normal.',
    sound_changevolumeby: 'Makes this sprite\'s sounds louder. A minus number makes them quieter.',
    sound_setvolumeto: 'Sets how loud this sprite\'s sounds are, from 0 (silent) to 100 (full).',
    sound_volume: 'Tells you how loud this sprite\'s sounds are, from 0 to 100.',

    event_whenflagclicked: 'Starts the blocks under it when somebody clicks the green flag. Most projects start here.',
    event_whenkeypressed: 'Starts the blocks under it when somebody presses that key.',
    event_whenthisspriteclicked: 'Starts the blocks under it when somebody clicks this sprite.',
    event_whenstageclicked: 'Starts the blocks under it when somebody clicks the background.',
    event_whenbackdropswitchesto: 'Starts the blocks under it when the backdrop changes to the one you picked. It\'s good ' +
        'for starting a new level.',
    event_whengreaterthan: 'Starts the blocks under it when the loudness or the timer goes above your number.',
    event_whenbroadcastreceived: 'Starts the blocks under it when any sprite broadcasts that message.',
    event_broadcast: 'Sends a message to every sprite and goes straight on. Sprites that have `when I receive [message1 v]` ' +
        'with the same message start those scripts.',
    event_broadcastandwait: 'Sends a message to every sprite, then waits until all the scripts it started have finished.',

    control_wait: 'Pauses this script. Other scripts keep going. You can use part of a second, like 0.5.',
    control_repeat: 'Runs the blocks inside it as many times as the number says, then goes on.',
    control_forever: 'Runs the blocks inside it again and again, and never stops until the project stops. Nothing can go ' +
        'under it.',
    control_if: 'Asks a question once. If the answer is yes, it runs the blocks inside. If not, it skips them.',
    control_if_else: 'Asks a question once. If the answer is yes, it runs the top part. If not, it runs the bottom part.',
    control_wait_until: 'Pauses this script until something becomes true, like a key being pressed.',
    control_repeat_until: 'Runs the blocks inside it again and again until something becomes true, then goes on.',
    control_stop: 'Stops scripts. "all" stops the whole project, and "this script" only stops the one it is in.',
    control_start_as_clone: 'Starts the blocks under it in every new clone, as soon as the clone is made.',
    control_create_clone_of: 'Makes a copy of a sprite while the project runs. The copies go away when the project stops.',
    control_delete_this_clone: 'Removes the clone that runs it. The real sprite stays.',

    sensing_touchingobject: 'Answers yes or no: is the sprite touching this thing right now? It goes in a pointy slot, like ' +
        'the one in `if <> then`.',
    sensing_touchingcolor: 'Answers yes or no: is the sprite touching this color right now? Click the color and then the ' +
        'dropper to pick one from the stage.',
    sensing_coloristouchingcolor: 'Answers yes or no: is one color of the sprite touching another color? It\'s good for ' +
        'checking just one part, like the feet.',
    sensing_distanceto: 'Tells you how far away something is. A small number means it is close.',
    sensing_askandwait: 'Shows a question with a box to type in, then waits. What was typed goes into `(answer)`.',
    sensing_answer: 'Holds what was typed the last time the project asked a question.',
    sensing_keypressed: 'Answers yes or no: is this key down right now? Ask it inside a `forever` for smooth moving.',
    sensing_mousedown: 'Answers yes or no: is the mouse button down right now?',
    sensing_mousex: 'Tells you how far across the stage the mouse pointer is.',
    sensing_mousey: 'Tells you how high the mouse pointer is.',
    sensing_setdragmode: 'Decides if people can drag the sprite with the mouse when the project is full screen.',
    sensing_loudness: 'Tells you how loud things are near the microphone, from 0 to 100. The browser asks before it listens.',
    sensing_timer: 'Counts the seconds since the green flag was clicked, or since the timer was reset.',
    sensing_resettimer: 'Puts the timer back to 0. It starts counting again right away.',
    sensing_of: 'Tells you something about another sprite or the stage, like its x position or one of its variables.',
    sensing_current: 'Tells you the date or the time right now, from the computer\'s clock.',
    sensing_dayssince2000: 'Tells you how many days have gone by since the year 2000 began.',
    sensing_username: 'Tells you the Scratch username of the person playing. It is empty if they aren\'t signed in.',

    operator_add: 'Adds two numbers together.',
    operator_subtract: 'Takes the second number away from the first.',
    operator_multiply: 'Multiplies two numbers.',
    operator_divide: 'Divides the first number by the second.',
    operator_random: 'Picks a surprise number from the first one to the second one. It can be different every time.',
    operator_gt: 'Answers yes or no: is the left side bigger than the right side?',
    operator_lt: 'Answers yes or no: is the left side smaller than the right side?',
    operator_equals: 'Answers yes or no: are both sides the same?',
    operator_and: 'Says yes only when both sides are yes.',
    operator_or: 'Says yes when one side is yes, or both.',
    operator_not: 'Flips the answer around: yes becomes no, and no becomes yes.',
    operator_join: 'Sticks two pieces of text together, like "Score: " and the number of points. Add your own space ' +
        'between them.',
    operator_letter_of: 'Gives you one letter from a word. Letter 1 is the first one.',
    operator_length: 'Counts how many letters are in a word.',
    operator_contains: 'Answers yes or no: is this letter or word somewhere inside the text?',
    operator_mod: 'Gives you what is left over after dividing. 7 mod 2 is 1. It\'s handy for finding odd and even numbers.',
    operator_round: 'Turns a number with a decimal point into the nearest whole number.',
    operator_mathop: 'Does special math with a number, like finding a square root, or rounding down with floor.',

    data_setvariableto: 'Puts something in a variable and forgets what was there before. Use it at the start to put a score ' +
        'back to 0.',
    data_changevariableby: 'Adds to the number in a variable. A minus number takes some away.',
    data_showvariable: 'Shows the variable on the stage so players can see it.',
    data_hidevariable: 'Hides the variable from the stage. It still works.',
    data_addtolist: 'Puts something new at the end of a list.',
    data_deleteoflist: 'Takes one thing out of a list. Everything after it moves up one place.',
    data_deletealloflist: 'Empties the list. It\'s good at the start, because lists remember things from last time.',
    data_insertatlist: 'Puts something new into a list at the place you choose. The things after it move down one place.',
    data_replaceitemoflist: 'Swaps one thing in a list for something else.',
    data_itemoflist: 'Gives you the thing at that place in the list. Item 1 is the first one.',
    data_itemnumoflist: 'Tells you which place something has in the list. It is 0 if it isn\'t there.',
    data_lengthoflist: 'Counts how many things are in the list.',
    data_listcontainsitem: 'Answers yes or no: is this thing in the list?',
    data_showlist: 'Shows the list on the stage.',
    data_hidelist: 'Hides the list from the stage. It still works.',

    pen_clear: 'Wipes away all the pen lines and stamps.',
    pen_stamp: 'Prints a picture of the sprite onto the stage. The picture can\'t move, but you can erase it.',
    pen_penDown: 'Puts the pen on the paper. From now on the sprite draws a line wherever it goes.',
    pen_penUp: 'Lifts the pen, so the sprite can move without drawing.',
    pen_setPenColorToColor: 'Picks the color of the pen.',
    pen_changePenColorParamBy: 'Changes the pen\'s color or brightness a little. Use it in a loop to draw a rainbow.',
    pen_setPenColorParamTo: 'Sets the pen\'s color or brightness to a number from 0 to 100.',
    pen_changePenSizeBy: 'Makes the pen line thicker. A minus number makes it thinner.',
    pen_setPenSizeTo: 'Sets how thick the pen line is.',

    music_playDrumForBeats: 'Plays a drum for that many beats.',
    music_restForBeats: 'Stays quiet for that many beats.',
    music_playNoteForBeats: 'Plays one musical note. 60 is middle C, and bigger numbers are higher.',
    music_setInstrument: 'Picks which instrument plays your notes.',
    music_setTempo: 'Sets how fast the music goes, in beats per minute.',
    music_changeTempo: 'Makes the music faster. A minus number makes it slower.',
    music_getTempo: 'Tells you how fast the music is going, in beats per minute.',

    text2speech_speakAndWaitBlock: 'Reads your words out loud. Scratch sends the words over the internet to do this, so ' +
        'don\'t use anything private.',
    text2speech_setVoiceBlock: 'Picks which voice reads your words.',
    text2speech_setLanguageBlock: 'Picks which language the voice speaks. It doesn\'t translate your words.'
};
