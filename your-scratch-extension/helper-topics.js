/**
 * What the Helper knows. All of it is written by people, so it is always the same and safe for every age.
 *
 * Adding a guide: copy one below and change the text. Blocks go in `backticks` or in a snippet, worded the way they are
 * in blocks.js, and (?) is a blank for the learner to fill in. {other} turns into the name of another sprite in the
 * learner's project. Run ./1-test.sh afterwards: it checks that every block exists and every link works.
 *
 *   words   what people type when they want this. Words before the | count the most. "arrow key" only counts when both
 *           words are there. Endings don't matter: "jump" also finds "jumping" and "jumps".
 */

/** "How do I...?" Each one is given in three steps, so the learner can stop as soon as they have the idea. */
const GUIDES = [
    {
        ask: 'How do I move my sprite with the arrow keys?',
        words: 'arrow key, keyboard, wasd, control my, control it, with key, press key, use key, steer, move, move my, move left, ' +
            'move right, move around, run around, walk around | key, arrow, left, right, up, down, walk',
        idea: 'The game has to keep asking "Is the right arrow key down?" and move a little each time the answer is yes. ' +
            'Which block repeats things and never stops?',
        blocks: ['forever', 'if <> then', '<key (right arrow v) pressed?>', 'change x by (10)', 'change y by (10)'],
        build: `when flag clicked
forever
  if <key (right arrow v) pressed?> then
    change x by (10)
  end
  if <key (left arrow v) pressed?> then
    change x by (?)
  end
end`,
        then: 'Which number makes it go left? When that works, add up and down with `change y by (10)`.',
        next: ['How do I make my sprite jump?', 'How do I make a character walk?', 'How do I make walls or a maze?']
    },
    {
        ask: 'How do I make my sprite jump?',
        words: 'jump, gravity, hop, leap, platformer, go up press | up, space',
        idea: 'A jump has two parts: go up a little a few times, then come down the same number of times. What would it look ' +
            'like if it went up in one big step?',
        blocks: ['when [space v] key pressed', 'repeat (10)', 'change y by (10)'],
        build: `when [space v] key pressed
repeat (10)
  change y by (10)
end
repeat (10)
  change y by (?)
end`,
        then: 'Which number brings it back to exactly where it started?',
        next: ['How do I move my sprite with the arrow keys?', 'How do I make walls or a maze?']
    },
    {
        ask: 'How do I make things fall from the sky?',
        words: 'fall, rain, snow, drop, come down, go down, from the sky, from the top, catch, catching game | apple, fruit, sky, top',
        idea: 'Falling is going down a little, again and again, until you reach the bottom. Then it can go back to the top and ' +
            'fall from a new place. How will your sprite know it is at the bottom?',
        blocks: ['go to x: (0) y: (180)', '(pick random (-220) to (220))', 'repeat until <>', '<(y position) < [-170]>',
            'change y by (-5)'],
        build: `when flag clicked
forever
  go to x: (pick random (-220) to (220)) y: (180)
  repeat until <(y position) < [-170]>
    change y by (?)
  end
end`,
        then: 'Falling means going down, so what kind of number do you need? A bigger one falls faster.',
        next: ['How do I keep score?', 'How do I know when two sprites touch?']
    },
    {
        ask: 'How do I keep score?',
        words: 'score, point, scoreboard, add point, score go up, count | counter, number',
        idea: 'A score is a number that Scratch remembers for you. That is called a **variable**, and you make one with ' +
            '"Make a Variable". It goes back to 0 at the start, and goes up when something good happens. When should your ' +
            'player get a point?',
        blocks: ['set [score v] to [0]', 'change [score v] by (1)', '<touching (mouse-pointer v)?>'],
        build: `when flag clicked
set [score v] to (?)
forever
  if <touching ({other} v)?> then
    change [score v] by (1)
    go to (random position v)
  end
end`,
        then: 'What should the score be when a new game starts? And why does the sprite go somewhere else after each point? ' +
            'Take that block out and watch your score!',
        next: ['How do I save a high score?', 'How do I add lives and a game over?', 'How do I make somebody win?']
    },
    {
        ask: 'How do I add lives and a game over?',
        words: 'live, life, health, heart, game over, end game, lose, lost, die, death, damage, hurt the player | hit, end, enemy, stop',
        idea: 'Lives are a **variable** that counts down. Set it at the start, take one away when your player gets hit, and ' +
            'check when there are none left. How many lives would be fair?',
        blocks: ['set [lives v] to [3]', 'change [lives v] by (-1)', '<(lives) < [1]>', 'stop [all v]'],
        build: `when flag clicked
set [lives v] to [3]
repeat until <(lives) < [1]>
  if <touching ({other} v)?> then
    change [lives v] by (?)
    go to x: (0) y: (0)
  end
end
say [Game over!] for (2) seconds
stop [all v]`,
        then: 'Which number takes one life away?',
        next: ['How do I make an enemy that chases the player?', 'How do I keep score?']
    },
    {
        ask: 'How do I make a timer or a countdown?',
        words: 'timer, countdown, count down, clock, time limit, stopwatch, seconds left, run out of time | time, seconds',
        idea: 'A countdown is a **variable** that goes down by 1 every second until it gets to 0. Which block waits for a ' +
            'second?',
        blocks: ['set [time v] to [30]', 'repeat until <>', '<(time) = [0]>', 'wait (1) seconds', 'change [time v] by (-1)'],
        build: `when flag clicked
set [time v] to [30]
repeat until <(time) = [0]>
  wait (?) seconds
  change [time v] by (-1)
end
say [Time is up!] for (2) seconds`,
        then: 'How long is it between each number? You could finish with `stop [all v]`.',
        next: ['How do I add lives and a game over?', 'How do I make somebody win?']
    },
    {
        ask: 'How do I make an enemy that chases the player?',
        words: 'enemy, chase, chasing, zombie, monster, ghost chase, follow the player, follow me, run after, villain, bad guy | ' +
            'follow, player, boss',
        idea: 'To chase something, the enemy looks at it and takes a small step, again and again. What happens to your game if ' +
            'its steps are bigger than the player\'s steps?',
        blocks: ['point towards ({other} v)', 'move (2) steps', 'forever'],
        build: `when flag clicked
go to x: (200) y: (100)
forever
  point towards ({other} v)
  move (?) steps
end`,
        then: 'Start with a small number and make it bigger until the game is fun.',
        next: ['How do I add lives and a game over?', 'How do I stop my sprite from going upside down?']
    },
    {
        ask: 'How do I make a sprite follow the mouse?',
        words: 'follow mouse, follow the mouse, mouse, cursor, pointer, drag | follow',
        idea: 'Your sprite has to go to the mouse pointer again and again, because the mouse keeps moving. What would you see ' +
            'if it only went there once?',
        blocks: ['forever', 'go to (mouse-pointer v)', 'point towards (mouse-pointer v)', 'move (5) steps'],
        build: `when flag clicked
forever
  go to (?)
end`,
        then: 'Pick the mouse pointer from the menu. For a slower follow, use `point towards (mouse-pointer v)` and ' +
            '`move (5) steps` instead.',
        next: ['How do I know when two sprites touch?', 'How do I keep score?']
    },
    {
        ask: 'How do I shoot or throw something?',
        words: 'shoot, bullet, laser, fire, fireball, throw, arrow and bow, cannon, blaster, snowball, projectile | ball, space',
        idea: 'Each shot is a copy of one sprite. Copies are called **clones**. The real one stays hidden, and every clone flies ' +
            'off by itself. When should a clone disappear?',
        blocks: ['create clone of (myself v)', 'when I start as a clone', 'go to ({other} v)', 'repeat until <>',
            'delete this clone'],
        build: `when flag clicked
hide

when [space v] key pressed
create clone of (myself v)

when I start as a clone
go to ({other} v)
show
repeat until <touching (?)?>
  move (10) steps
end
delete this clone`,
        then: 'These blocks go on the thing you are shooting. What does it touch when it reaches the end of the stage?',
        next: ['How do I make lots of copies of a sprite?', 'How do I make an enemy that chases the player?']
    },
    {
        ask: 'How do I make lots of copies of a sprite?',
        words: 'clone, copies, copy of, lots of, spawn, duplicate while, many sprite, more enemy | many, copy, multiple',
        idea: 'You only need one sprite. While the project runs it can make copies of itself, called **clones**. What should ' +
            'every new clone do first?',
        blocks: ['create clone of (myself v)', 'when I start as a clone', 'go to (random position v)', 'delete this clone'],
        build: `when flag clicked
hide
repeat (10)
  create clone of (myself v)
  wait (?) seconds
end

when I start as a clone
go to (random position v)
show`,
        then: 'How long should it wait before the next one appears?',
        next: ['How do I make things fall from the sky?', 'How do I shoot or throw something?']
    },
    {
        ask: 'How do I know when two sprites touch?',
        words: 'touch, collide, collision, bump, crash, hit each other, when they hit | hit, two sprite',
        idea: '"Are they touching?" has a yes or no answer, so it is a pointy block in **Sensing**. The answer changes all the ' +
            'time while things move. How can you keep asking?',
        blocks: ['forever', 'if <> then', '<touching ({other} v)?>'],
        build: `when flag clicked
forever
  if <touching (?)?> then
    say [Got you!] for (1) seconds
  end
end`,
        then: 'Pick the other sprite from the menu. What should happen when they touch?',
        next: ['How do I keep score?', 'How do I add lives and a game over?', 'How do I collect things?']
    },
    {
        ask: 'How do I collect things?',
        words: 'collect, coin, pick up, pickup, eat, gem, grab, treasure, food, star | item, touch, disappear',
        idea: 'The thing you collect waits until the player touches it. Then it gives a point and disappears. Which sprite ' +
            'should have these blocks: the player, or the thing?',
        blocks: ['wait until <>', '<touching ({other} v)?>', 'change [score v] by (1)', 'hide', 'show'],
        build: `when flag clicked
show
wait until <touching ({other} v)?>
change [score v] by (?)
hide`,
        then: 'How many points is it worth? Why does it need a `show` at the start?',
        next: ['How do I keep score?', 'How do I make a list of things, like a bag?']
    },
    {
        ask: 'How do I change the level or the background?',
        words: 'level, next level, new level, backdrop, background, scene, change place, cutscene, another room, door | world, stage, screen, ' +
            'change',
        idea: 'A new level is often just a new backdrop. When the backdrop changes, every sprite can hear about it and get ' +
            'ready. What has to happen before your player gets to level 2?',
        blocks: ['switch backdrop to (backdrop2 v)', 'when backdrop switches to [backdrop2 v]', 'wait until <>'],
        build: `when flag clicked
switch backdrop to (backdrop1 v)
wait until <(score) = (?)>
switch backdrop to (backdrop2 v)

when backdrop switches to [backdrop2 v]
go to x: (-200) y: (0)`,
        then: 'How many points finish level 1? You can add more backdrops with the button in the bottom right corner.',
        next: ['How do I make a start screen?', 'How do I keep score?']
    },
    {
        ask: 'How do I make a character walk?',
        words: 'animate, animation, character walk, costume change, change costume, walk cycle, look like walking, dance, dancing, wave, flap, ' +
            'cartoon | walk, run, costume, move',
        idea: 'Cartoons are pictures that change quickly. Your sprite\'s pictures are in the **Costumes** tab. What happens if ' +
            'they change too fast to see?',
        blocks: ['next costume', 'wait (0.1) seconds', 'forever'],
        build: `when flag clicked
forever
  next costume
  wait (?) seconds
end`,
        then: 'Try 1 first, then something smaller like 0.1. Which one looks best?',
        next: ['How do I move my sprite with the arrow keys?', 'How do I play music or sounds?']
    },
    {
        ask: 'How do I make two sprites talk to each other?',
        words: 'talk, conversation, dialogue, speak, chat with, story, tell a story, knock knock, joke | say, speech, bubble',
        idea: 'When two people talk, one of them waits while the other one speaks. How long does the second sprite have to wait ' +
            'before it answers?',
        blocks: ['say [Knock knock!] for (2) seconds', 'wait (2) seconds'],
        build: `when flag clicked
say [Knock knock!] for (2) seconds
wait (?) seconds
say [Lettuce!] for (2) seconds`,
        then: 'This is the first sprite. The second one starts with a wait, and then says "Who\'s there?"',
        next: ['How do I send a message to another sprite?', 'How do I ask the player a question?']
    },
    {
        ask: 'How do I send a message to another sprite?',
        words: 'broadcast, message, send message, tell another sprite, tell other sprite, signal, make another sprite, when I receive, ' +
            'start another sprite | other sprite',
        idea: 'One sprite can shout a message that every sprite hears. That is a **broadcast**. A sprite only reacts if it has a ' +
            'script waiting for that exact message. What should the other sprite do when it hears it?',
        blocks: ['broadcast (message1 v)', 'when I receive [message1 v]'],
        build: `when this sprite clicked
broadcast (open door v)

when I receive [open door v]
?`,
        then: 'The first script goes on one sprite and the second goes on another. The message has to be the same in both.',
        next: ['How do I make a start screen?', 'How do I change the level or the background?']
    },
    {
        ask: 'How do I make something random?',
        words: 'random, dice, surprise, lucky, chance, pick a number, different every time, coin flip | pick, choose',
        idea: 'Scratch can pick a surprise number for you. You choose the smallest and the biggest it can be. Where in your ' +
            'project would a surprise be fun?',
        blocks: ['(pick random (1) to (10))', 'go to (random position v)'],
        build: `when this sprite clicked
set [dice v] to (pick random (1) to (?))
say (dice) for (2) seconds`,
        then: 'What is the biggest number on a dice? The round green block fits into any round slot, like the one in `wait (1) ' +
            'seconds`.',
        next: ['How do I make things fall from the sky?', 'How do I make lots of copies of a sprite?']
    },
    {
        ask: 'How do I ask the player a question?',
        words: 'quiz, ask, question, answer, trivia, type in, password, type something, math game | right, wrong, input',
        idea: 'Scratch can ask a question and wait for somebody to type. What they typed goes into the round `(answer)` block. ' +
            'How will you check if it is right?',
        blocks: ['ask [What is 3 times 4?] and wait', '(answer)', 'if <> then', '<(answer) = [12]>'],
        build: `when flag clicked
ask [What is 3 times 4?] and wait
if <(answer) = (?)> then
  say [Right!] for (2) seconds
else
  say [Not quite!] for (2) seconds
end`,
        then: 'Type the right answer into the blank. Then add more questions underneath.',
        next: ['How do I keep score?', 'How do I make something random?']
    },
    {
        ask: 'How do I make a start screen?',
        words: 'start screen, start button, play button, menu, title screen, home screen, press start, begin button | button, ' +
            'start, title',
        idea: 'A start screen has a button that tells all the other sprites "go!" and then hides. How can one sprite tell all ' +
            'the others something at the same moment?',
        blocks: ['when this sprite clicked', 'broadcast (start v)', 'when I receive [start v]', 'hide', 'show'],
        build: `when flag clicked
show

when this sprite clicked
hide
broadcast (?)`,
        then: 'These blocks go on the button. Make a new message called "start". Then the other sprites use ' +
            '`when I receive [start v]` in place of the green flag.',
        next: ['How do I send a message to another sprite?', 'How do I change the level or the background?']
    },
    {
        ask: 'How do I save a high score?',
        words: 'high score, highscore, best score, record, top score | best',
        idea: 'A high score is a second **variable** that never goes back to 0. At the end of the game you compare the two. When ' +
            'should the high score change?',
        blocks: ['if <> then', '<(score) > (high score)>', 'set [high score v] to (score)'],
        build: `if <(score) > (?)> then
  set [high score v] to (score)
end`,
        then: 'Drag a round orange block into the blank. Put this at the very end of your game.',
        next: ['How do I keep score?', 'How do I make somebody win?']
    },
    {
        ask: 'How do I make somebody win?',
        words: 'win, winner, victory, finish line, you win, beat the game | end, finish, stop',
        idea: 'The game has to notice the moment the player has done enough. What has to be true for them to win?',
        blocks: ['wait until <>', '<(score) = [10]>', 'say [You win!] for (2) seconds', 'stop [all v]'],
        build: `when flag clicked
set [score v] to [0]
wait until <(score) = (?)>
say [You win!] for (2) seconds
stop [all v]`,
        then: 'How many points should they need?',
        next: ['How do I add lives and a game over?', 'How do I save a high score?']
    },
    {
        ask: 'How do I draw lines or shapes?',
        words: 'draw, draw line, draw shape, draw a square, draw a circle, pen, spiral, drawing game, paint game, trail | line, ' +
            'shape, square, circle, paint',
        idea: 'Add the **Pen** extension first, with the button in the bottom left corner. When the pen is down, your sprite ' +
            'draws a line wherever it goes. How does a sprite have to move to make a square?',
        blocks: ['erase all', 'pen down', 'repeat (4)', 'move (100) steps', 'turn right (90) degrees'],
        build: `when flag clicked
erase all
pen down
repeat (?)
  move (100) steps
  turn right (90) degrees
end
pen up`,
        then: 'How many sides does a square have? What do you get with 3 sides and 120 degrees?',
        next: ['How do I make something random?', 'How do I make a sprite follow the mouse?']
    },
    {
        ask: 'How do I play music or sounds?',
        words: 'music, sound, song, noise, sound effect, background music, loud | play, voice, beat',
        idea: 'You can add sounds in the **Sounds** tab. Music that keeps going has to start again each time it ends. Which block ' +
            'waits until the sound is finished?',
        blocks: ['play sound (Meow v) until done', 'start sound (Meow v)', 'forever'],
        build: `when flag clicked
forever
  play sound (?) until done
end`,
        then: 'Pick your music from the menu. For a quick sound, like when you get a point, use `start sound (Meow v)`.',
        next: ['How do I make a character walk?', 'How do I send a message to another sprite?']
    },
    {
        ask: 'How do I make walls or a maze?',
        words: 'wall, maze, solid, go through, walk through, block the way, platform, stand on, floor, ground, labyrinth | stop, ' +
            'touch, through',
        idea: 'A wall can\'t stop a sprite by itself. The trick is to move, check if you are touching the wall, and step back if ' +
            'you are. How far back should the step be?',
        blocks: ['if <> then', '<touching color [#000000]?>', 'change x by (-5)'],
        build: `when flag clicked
forever
  if <key (right arrow v) pressed?> then
    change x by (5)
    if <touching color [#000000]?> then
      change x by (?)
    end
  end
end`,
        then: 'Which number undoes the 5? Click the color and use the dropper to pick the color of your wall.',
        next: ['How do I move my sprite with the arrow keys?', 'How do I change the level or the background?']
    },
    {
        ask: 'How do I make a ball bounce?',
        words: 'bounce, pong, paddle, bouncing ball, breakout | ball, edge, wall',
        idea: 'A bouncing ball keeps moving and turns around when it gets to the edge. There is a block in **Motion** that does ' +
            'the turning for you. Can you find it?',
        blocks: ['point in direction (45)', 'forever', 'move (10) steps', 'if on edge, bounce'],
        build: `when flag clicked
point in direction (45)
forever
  move (?) steps
  if on edge, bounce
end`,
        then: 'How fast should the ball go? For a paddle, check `<touching ({other} v)?>` and point the ball another way.',
        next: ['How do I know when two sprites touch?', 'How do I keep score?']
    },
    {
        ask: 'How do I make my sprite faster or slower?',
        words: 'faster, slower, speed, too fast, too slow, slow down, speed up, slow motion | fast, slow',
        idea: 'Speed is how big each step is, and how often it happens. Small steps, or a short wait, are slower. What is the ' +
            'number in your move block now?',
        blocks: ['move (3) steps', 'wait (0.1) seconds', 'set [speed v] to [3]'],
        build: `when flag clicked
set [speed v] to (?)
forever
  move (speed) steps
end`,
        then: 'With a **variable** you only change one number. You could even make it go up during the game!',
        next: ['How do I move my sprite with the arrow keys?', 'How do I make my own block?']
    },
    {
        ask: 'How do I make my own block?',
        words: 'own block, custom block, function, define, make a block, new block | block, tidy, neat',
        idea: 'If you use the same blocks in many places, give them a name. Then you only build them once. Which part of your ' +
            'project do you use again and again?',
        blocks: ['define jump'],
        build: `define jump
repeat (10)
  change y by (10)
end
repeat (10)
  change y by (?)
end

when [space v] key pressed
jump`,
        then: 'Go to **My Blocks** and choose "Make a Block". It only works in the sprite you make it in.',
        next: ['How do I make my sprite jump?', 'How do I send a message to another sprite?']
    },
    {
        ask: 'How do I make a list of things, like a bag?',
        words: 'list, inventory, bag, backpack in, remember many, shopping list, store thing, names | item, remember, many',
        idea: 'A **variable** remembers one thing. A **list** remembers lots of things, in order. You make one with "Make a ' +
            'List". What will you put in yours?',
        blocks: ['delete all of [bag v]', 'add [key] to [bag v]', '<[bag v] contains [key]?>'],
        build: `when flag clicked
delete all of [bag v]

when this sprite clicked
add (?) to [bag v]
hide`,
        then: 'Later you can check `<[bag v] contains [key]?>` to see if the player has it.',
        next: ['How do I collect things?', 'How do I ask the player a question?']
    },
    {
        ask: 'How do I put my sprite in an exact place?',
        words: 'exact place, go to a place, certain place, starting place, start in the, start position, position, coordinate, ' +
            'x and y, x y, middle, center, corner | place, spot, where, put, x, y',
        idea: 'The stage is like a map. x says how far across, from -240 to 240, and y says how high, from -180 to 180. The ' +
            'middle is 0, 0. Drag your sprite somewhere and look at the numbers under the stage. Where do you want it?',
        blocks: ['go to x: (0) y: (0)', 'glide (1) secs to x: (0) y: (0)'],
        build: `when flag clicked
go to x: (?) y: (?)`,
        then: 'Use the numbers you found under the stage.',
        next: ['How do I make a sprite glide smoothly?', 'How do I move my sprite with the arrow keys?']
    },
    {
        ask: 'How do I make a sprite glide smoothly?',
        words: 'glide, smooth, smoothly, slide, fly across, float, swim | move, slowly, across',
        idea: 'Gliding is moving to a place bit by bit. You choose the place and how long it takes. What happens if it takes ' +
            'more seconds?',
        blocks: ['glide (1) secs to (random position v)', 'glide (1) secs to x: (0) y: (0)'],
        build: `when flag clicked
forever
  glide (?) secs to (random position v)
end`,
        then: 'Try 1 and then 3. Which one is slower?',
        next: ['How do I put my sprite in an exact place?', 'How do I make things fall from the sky?']
    },
    {
        ask: 'How do I make a sprite appear or disappear?',
        words: 'appear, make disappear, vanish, invisible, hide, show, fade, fade out, see through, ghost effect | disappear, gone',
        idea: '`hide` and `show` are in **Looks**. To fade away slowly, use the ghost effect a little at a time. How many steps ' +
            'would it take to get from 0 to 100?',
        blocks: ['hide', 'show', 'change [ghost v] effect by (10)', 'clear graphic effects'],
        build: `when this sprite clicked
repeat (10)
  change [ghost v] effect by (?)
end
hide`,
        then: 'Ghost goes from 0 to 100, and it repeats 10 times. How much is each step? Put a `show` at the start of your game ' +
            'so the sprite comes back.',
        next: ['How do I collect things?', 'How do I make a character walk?']
    },
    {
        ask: 'How do I make my sprite bigger or smaller?',
        words: 'bigger, smaller, size, grow, shrink, tiny, huge, zoom | big, small, large',
        idea: '100 is normal size. You can jump to a size, or grow a little at a time. Which one looks better for what you are ' +
            'making?',
        blocks: ['set size to (100) %', 'change size by (10)'],
        build: `when this sprite clicked
repeat (10)
  change size by (?)
end`,
        then: 'A plus number grows. How would you make it shrink? Put `set size to (100) %` at the start to begin at normal size.',
        next: ['How do I make a character walk?', 'How do I make a sprite appear or disappear?']
    },
    {
        ask: 'How do I stop my sprite from going upside down?',
        words: 'upside down, upside, flip, turned over, on its head, rotation style, face left, facing left, mirror, wrong way | ' +
            'rotate, turn',
        idea: 'Sprites turn all the way around, so facing left puts them on their head. There is a setting for that in ' +
            '**Motion**. Which choice only lets them face left or right?',
        blocks: ['set rotation style [left-right v]'],
        build: `when flag clicked
set rotation style [?]`,
        then: 'Open the menu and try each one while your sprite moves left.',
        next: ['How do I move my sprite with the arrow keys?', 'How do I make an enemy that chases the player?']
    }
];

/** Answers to "What is a...?" */
const WORDS = [
    {ask: 'What is a sprite?', words: 'sprite', text: 'A **sprite** is a character or a thing in your project, like the cat. ' +
        'Every sprite has its own blocks, costumes and sounds. You can see them all under the stage.'},
    {ask: 'What is the stage?', words: 'stage', text: 'The **stage** is the place where your project happens, in the top right ' +
        'corner. It can have its own blocks too. Its pictures are called backdrops.'},
    {ask: 'What is a costume?', words: 'costume', text: 'A **costume** is one picture of a sprite. A sprite can have many, and ' +
        'switching between them makes it look like it is moving. They are in the Costumes tab.'},
    {ask: 'What is a backdrop?', words: 'backdrop, background', text: 'A **backdrop** is a picture behind all the sprites. You can ' +
        'add more with the button in the bottom right corner, and change them with `switch backdrop to (backdrop1 v)`.'},
    {ask: 'What is a script?', words: 'script, code, program', text: 'A **script** is a stack of blocks that are joined together. ' +
        'They run one after the other, from top to bottom. A sprite can have lots of scripts.'},
    {ask: 'What is a hat block?', words: 'hat, hat block, event, start block', text: 'A **hat block** has a round top and starts a ' +
        'script. Blocks with no hat on top never run by themselves. The most used one is `when flag clicked`. They are yellow, ' +
        'in **Events**.'},
    {ask: 'What is a loop?', words: 'loop, repeat block, iteration', text: 'A **loop** runs the blocks inside it again and again. ' +
        '`repeat (10)` stops after 10 times, and `forever` never stops. Loops are in **Control**.'},
    {ask: 'What is a variable?', words: 'variable', text: 'A **variable** is a box with a name that remembers one thing, like a ' +
        'score. You can put something in it with `set [score v] to [0]`, add to it with `change [score v] by (1)`, and look ' +
        'inside with `(score)`.', next: ['How do I keep score?', 'How do I make a timer or a countdown?']},
    {ask: 'What is a list?', words: 'list, array', text: 'A **list** remembers lots of things in order, like a shopping list. Make ' +
        'one in **Variables** with "Make a List".', next: ['How do I make a list of things, like a bag?']},
    {ask: 'What is a clone?', words: 'clone', text: 'A **clone** is a copy of a sprite that a script makes while the project runs. ' +
        'Clones are good for bullets, rain or lots of enemies. They go away when the project stops.',
    next: ['How do I make lots of copies of a sprite?', 'How do I shoot or throw something?']},
    {ask: 'What is a broadcast?', words: 'broadcast, message', text: 'A **broadcast** is a message that one sprite sends and every ' +
        'sprite hears. Any sprite with `when I receive [message1 v]` and the same message starts that script.',
    next: ['How do I send a message to another sprite?']},
    {ask: 'What is a condition?', words: 'condition, if then, boolean, pointy block, true or false, if statement', text: 'A ' +
        '**condition** is a question with a yes or no answer, like `<touching (edge v)?>`. Conditions are pointy blocks, and they ' +
        'fit in pointy slots, like the one in `if <> then`.'},
    {ask: 'What are x and y?', words: 'x, y, x and y, coordinate, axis, x position, y position', text: '**x** says how far across ' +
        'the stage something is, from -240 on the left to 240 on the right. **y** says how high it is, from -180 at the bottom to ' +
        '180 at the top. The middle is 0, 0.', next: ['How do I put my sprite in an exact place?']},
    {ask: 'What is an extension?', words: 'extension', text: 'An **extension** adds extra blocks to Scratch, like Pen for drawing or ' +
        'Music for notes. Add one with the button in the bottom left corner.'},
    {ask: 'What is a bug?', words: 'bug, debug, glitch', text: 'A **bug** is a mistake that makes a project do something you ' +
        'didn\'t want. Everybody makes them! Finding and fixing them is called debugging. A good way to start: run one small ' +
        'part at a time by clicking on it.'},
    {ask: 'What is a round block?', words: 'reporter, round block, oval block', text: 'A **round block** holds a value, like a number or a word. ' +
        'It fits into round and square slots in other blocks. Click one to see what is inside it, like `(x position)`.'}
];

/** How to use the editor. */
const EDITOR = [
    {ask: 'How do I add a sprite?', words: 'add sprite, new sprite, add another sprite, another character, more character, add character, new character, ' +
        'get sprite, choose sprite, upload picture, upload image | add, character', text: 'Click the round blue cat button in the bottom right corner, under ' +
        'the stage. You can choose one, paint your own, or upload a picture.'},
    {ask: 'How do I draw my own sprite?', words: 'draw my own, draw sprite, paint sprite, draw costume, make my own sprite, design, edit ' +
        'costume, change color of | draw, paint, own', text: 'Click the **Costumes** tab in the top left corner. There you can ' +
        'draw, change colors and erase. For a brand new sprite, hold the mouse over the round blue cat button and pick the ' +
        'paintbrush.'},
    {ask: 'How do I add a backdrop?', words: 'add backdrop, add background, new background, new backdrop, get background | add',
        text: 'Click the round blue picture button in the very bottom right corner. You can choose one, paint your own, or upload ' +
        'a picture.', next: ['How do I change the level or the background?']},
    {ask: 'How do I save my project?', words: 'save, save project, keep my project, download project, load project, open project, lost my ' +
        'project | file, load, computer', text: 'Click **File** at the top, then "Save to your computer". To open it again, click ' +
        '**File** and "Load from your computer". This page doesn\'t save by itself, so save often!'},
    {ask: 'How do I delete a block?', words: 'delete block, remove block, get rid, throw away, undo, made mistake, go back, trash, delete sprite, remove sprite | ' +
        'delete, remove', text: 'Drag the block back to the block list on the left and let go. To get something back, press Ctrl+Z ' +
        '(Command+Z on a Mac). To delete a sprite, click it and then the little trash can.'},
    {ask: 'How do I copy blocks to another sprite?', words: 'copy block, copy code, copy script, same block, duplicate, copy to another | ' +
        'copy', text: 'Drag the blocks onto the other sprite\'s picture under the stage and let go. The first sprite keeps its blocks ' +
        'too. To copy blocks in the same sprite, right-click them and choose "Duplicate".'},
    {ask: 'How do I make a variable?', words: 'make variable, create variable, new variable, add variable | variable', text: 'Go to ' +
        '**Variables** in the block list and click "Make a Variable". Give it a clear name, like score or lives.',
    next: ['What is a variable?', 'How do I keep score?']},
    {ask: 'How do I add a sound?', words: 'add sound, record, record voice, microphone, upload sound, new sound, add music | add', text: 'Click the ' +
        '**Sounds** tab in the top left corner. The round blue button at the bottom lets you choose a sound, record one or upload one.',
    next: ['How do I play music or sounds?']},
    {ask: 'How do I add an extension?', words: 'add extension, extra block, more block, pen block, find pen | extension', text: 'Click ' +
        'the blue button in the bottom left corner of the page, then pick one. Its blocks show up at the end of the block list.'},
    {ask: 'How do I share my project?', words: 'share, publish, post, show my friend, upload to scratch, send my project | friend, online',
        text: 'Save your project with **File** and "Save to your computer". To put it online you need an account at ' +
        'scratch.mit.edu, so ask a grown-up to help. Leave your real name and other private things out of it.'}
];

/** "Something is wrong." `checks` are the ones from project-checks.js to try first. */
const PROBLEMS = [
    {
        ask: 'Nothing happens when I click the flag',
        words: 'nothing happen, not start, does nothing, not do anything, not work when click, flag not work, green flag, not ' +
            'run, not working at all | nothing, start, flag, run, click',
        checks: ['noStart', 'emptySlot', 'once', 'noSender', 'loose', 'missingBlock', 'emptyLoop'],
        text: 'Look at the top of your script. Only scripts with `when flag clicked` start with the green flag. Then click the ' +
            'script itself: does it work when you click it? If it does, the hat block is the problem.'
    },
    {
        ask: 'My sprite disappeared',
        words: 'sprite disappear, cat disappear, disappeared, sprite gone, not see, not find my, where is my, where did, ' +
            'vanished, sprite missing, not show up, not showing, lost my sprite | disappear, invisible, gone',
        checks: ['hiddenNow', 'staysHidden', 'offStage', 'tiny'],
        text: 'Three things to look at: is the eye next to "Show" turned on under the stage? Are x and y between -240 and 240, ' +
            'and -180 and 180? Is the size bigger than 10? It could also be behind another sprite.'
    },
    {
        ask: 'It only happens once',
        words: 'only once, one time, only happen, only work once, just once, not keep, stop after one, not repeat, moves once, only one, only go one | ' +
            'once, keep',
        checks: ['once', 'movesOnce', 'bounceOnce'],
        text: 'Blocks run one time from top to bottom, and then the script is over. To make something keep going, put it inside ' +
            'a `forever`. Which blocks should happen again and again?'
    },
    {
        ask: 'It never stops',
        words: 'never stop, never end, not stop, not end, keep going, how to stop, make it stop, infinite | stop',
        checks: ['stuckLoop', 'emptySlot', 'cloneFlood'],
        text: 'A `forever` never stops by itself. You can use `repeat until <>` with a question in the pointy slot, or ' +
            '`stop [all v]` when the game is over. What should make it stop?'
    },
    {
        ask: 'My score goes up too much',
        words: 'score too much, score too fast, score keep, score keep going, too many point, score not stop, extra point, more ' +
            'than one point, score crazy, lose all my live, live too fast | score, live, many',
        checks: ['manyPoints', 'neverReset'],
        text: 'If the points are inside a loop, one touch can count many times, because Scratch checks about 30 times a second. ' +
            'After a point, move one of the sprites away or add a short wait.'
    },
    {
        ask: 'My score is wrong at the start',
        words: 'score wrong, score not reset, reset score, score start, old score, score not go back, score stay, score still | reset, wrong, ' +
            'score',
        checks: ['neverReset', 'typedName'],
        text: 'Variables remember their number from the last game. Put `set [score v] to [0]` under `when flag clicked`.'
    },
    {
        ask: 'It checks but nothing happens',
        words: 'if not work, touching not work, not touching, not notice, not detect, key not work, if statement not, check but nothing | touching, ' +
            'if, detect',
        checks: ['once', 'emptySlot', 'exactPlace', 'typedName', 'fixedAnswer', 'emptyLoop'],
        text: 'An `if <> then` asks its question only once. If it isn\'t inside a `forever`, it is probably over before anything ' +
            'happens. Is yours inside a loop?'
    },
    {
        ask: 'My message doesn\'t work',
        words: 'message not work, broadcast not work, not receive, message not, broadcast not | message, broadcast',
        checks: ['noReceiver', 'noSender'],
        text: 'The message has to be exactly the same in `broadcast (message1 v)` and in `when I receive [message1 v]`. Check ' +
            'both menus, letter by letter.'
    },
    {
        ask: 'My clones don\'t work',
        words: 'clone not work, clone not, clone stuck, too many clone, no clone | clone',
        checks: ['cloneIdle', 'cloneNever', 'cloneFlood', 'staysHidden'],
        text: 'Clones start with `when I start as a clone`. If the real sprite is hidden, every clone starts hidden too, so it ' +
            'needs a `show`.'
    },
    {
        ask: 'It goes too fast to see',
        words: 'too fast to see, so fast, costume fast, flash, flicker, blink, costume too fast, animation too fast, glitchy | fast, animation',
        checks: ['tooFast', 'movesOnce'],
        text: 'Scratch runs about 30 steps a second. Add `wait (0.1) seconds` inside the loop to slow it down.'
    },
    {
        ask: 'Moving with the keys is jerky',
        words: 'jerky, move jerky, laggy, lag, choppy, delay when, stutter, pause when, not smooth, slow to move | key, smooth, slow',
        checks: ['jerky'],
        text: 'Checking keys inside a `forever` with `<key (right arrow v) pressed?>` is smoother than using `when [space v] key ' +
            'pressed`.',
        next: ['How do I move my sprite with the arrow keys?']
    },
    {
        ask: 'It starts in the wrong place',
        words: 'wrong place, start in the wrong, not start where, not go back, start position wrong, begin in | start, place',
        checks: ['startPlace', 'offStage'],
        text: 'Sprites stay where the last game left them. Put `go to x: (0) y: (0)` under `when flag clicked`, with the numbers ' +
            'for your starting place.'
    },
    {
        ask: 'My sound is strange or doesn\'t play',
        words: 'sound not work, sound not, no sound, not hear, buzz, buzzing, sound weird, sound over and over, music not | ' +
            'sound, music, loud',
        checks: ['soundRestarts', 'silent'],
        text: 'Check that your computer isn\'t muted and that the sprite really has that sound in its **Sounds** tab. Inside a ' +
            'loop, use `play sound (Meow v) until done`.'
    }
];

/** Things to make, for "Give me an idea". */
const IDEAS = [
    {name: 'Catch the fruit', text: 'Fruit falls from the sky and you catch it with a bowl. Every catch is a point. First ' +
        'step: make one apple fall.', next: 'How do I make things fall from the sky?'},
    {name: 'Maze', text: 'Draw a maze as a backdrop and walk through it without touching the walls. First step: make your ' +
        'sprite move with the arrow keys.', next: 'How do I move my sprite with the arrow keys?'},
    {name: 'Knock knock', text: 'Two sprites tell each other a joke. First step: make the first one say "Knock knock!"',
        next: 'How do I make two sprites talk to each other?'},
    {name: 'Dance party', text: 'A sprite dances to music and the lights change color. First step: make your sprite switch ' +
        'costumes.', next: 'How do I make a character walk?'},
    {name: 'Dodge the rocks', text: 'You fly a ship and rocks come at you. How long can you last? First step: make one rock ' +
        'fall.', next: 'How do I make things fall from the sky?'},
    {name: 'Quiz master', text: 'A sprite asks three questions about something you know a lot about. First step: ask one ' +
        'question and check the answer.', next: 'How do I ask the player a question?'},
    {name: 'Magic pen', text: 'Click a sprite and it draws a pattern in rainbow colors. First step: draw one square.',
        next: 'How do I draw lines or shapes?'},
    {name: 'Hide and seek', text: 'A ghost appears in a new place each time, and you have to click it quickly. First step: make ' +
        'it jump to a random place.', next: 'How do I make something random?'},
    {name: 'Virtual pet', text: 'Your pet gets hungry, and you have to feed it. First step: make a variable called hunger that ' +
        'goes up.', next: 'How do I make a timer or a countdown?'},
    {name: 'Bouncing ball', text: 'Keep a ball in the air with a paddle. First step: make the ball bounce around the stage.',
        next: 'How do I make a ball bounce?'},
    {name: 'Zombie chase', text: 'Run away from a zombie and collect coins on the way. First step: make the zombie follow you.',
        next: 'How do I make an enemy that chases the player?'},
    {name: 'Your own story', text: 'Tell a story with three scenes. First step: choose three backdrops and switch between them.',
        next: 'How do I change the level or the background?'}
];

/** The "How do I...?" menu. */
const MENU = [
    {name: 'Moving around', asks: [
        'How do I move my sprite with the arrow keys?', 'How do I make my sprite jump?',
        'How do I make a sprite follow the mouse?', 'How do I put my sprite in an exact place?',
        'How do I make a sprite glide smoothly?', 'How do I make a ball bounce?',
        'How do I make my sprite faster or slower?', 'How do I stop my sprite from going upside down?'
    ]},
    {name: 'Making a game', asks: [
        'How do I keep score?', 'How do I know when two sprites touch?', 'How do I make things fall from the sky?',
        'How do I make an enemy that chases the player?', 'How do I add lives and a game over?',
        'How do I make a timer or a countdown?', 'How do I collect things?', 'How do I make walls or a maze?',
        'How do I shoot or throw something?', 'How do I make somebody win?', 'How do I save a high score?',
        'How do I make a start screen?', 'How do I change the level or the background?'
    ]},
    {name: 'Looks and sounds', asks: [
        'How do I make a character walk?', 'How do I make a sprite appear or disappear?',
        'How do I make my sprite bigger or smaller?', 'How do I play music or sounds?', 'How do I draw lines or shapes?'
    ]},
    {name: 'Stories and quizzes', asks: [
        'How do I make two sprites talk to each other?', 'How do I ask the player a question?',
        'How do I send a message to another sprite?'
    ]},
    {name: 'Clever tricks', asks: [
        'How do I make lots of copies of a sprite?', 'How do I make something random?', 'How do I make my own block?',
        'How do I make a list of things, like a bag?'
    ]},
    {name: 'Using the editor', asks: EDITOR.map(({ask}) => ask)}
];

module.exports = {EDITOR, GUIDES, IDEAS, MENU, PROBLEMS, WORDS};
