import type { LessonTextEn, QuizQuestion } from './types'

const q = (x: Omit<QuizQuestion, 'kind'> & { kind?: QuizQuestion['kind'] }): QuizQuestion => ({ kind: 'mcq', ...x })

/** English text of the "Think Like a Robot" module, lesson by lesson (same order as the Turkish module). */
export const modul13En: LessonTextEn[] = [
  {
    title: 'Order matters: the morning routine',
    problem: 'A robot wants to get ready for school but does not know the order. What happens if you put on the shoes first and the socks after?',
    contentMd: `## Getting ready
Prepare five paper strips or cards. A pencil is enough; no screen is needed.

## Activity
1. **Robot game.** A friend is the robot. The robot only does what you say and nothing else. Tell it "take the pencil". What did the robot do? You may need to say "take the pencil and put it on the desk".
2. **Morning routine cards.** Write or draw these five jobs on separate cards: *wake up*, *wash your face*, *put on socks*, *put on shoes*, *take your bag*. Shuffle the cards, then put them in the right order.
3. **Wrong order.** Swap two cards: put the shoes before the socks. If the robot does this order exactly, what happens? Laugh about it with the class, then fix it.
4. **Algorithm.** Cards in the right order are an **algorithm**: ordered instructions that explain a job step by step. Now do the same for **washing your hands** with your own cards (at least 4 steps).
5. If you like, show another class: can two different card orders both be right? (Example: can taking the bag and putting on the shoes swap places?)

## For the teacher and parent
The aim is the idea of "order": commands are done one by one, in order, and a computer does not skip or fix things with its own mind. If the child builds a wrong order, do not correct it; watch the result together in the robot game and ask "What did the robot do? What did you want?"`,
    question: 'The robot does your order exactly. Why can the result change if we change the order?',
    concepts: [
      { term: 'Algorithm', definition: 'A list of ordered instructions that explains a job step by step.', example: 'Washing hands: turn on the tap, wet, soap, rinse, dry.', pitfall: 'Thinking steps can swap places; in most jobs the order changes the result.' },
      { term: 'Order', definition: 'Which command is done first and which comes after.', example: 'First the socks, then the shoes.', pitfall: 'Thinking the robot will fix a wrong order by itself; it only does what it is told.' },
      { term: 'Command', definition: 'One single job told to a robot or computer.', example: '"Go forward", "take the bag".', pitfall: 'Leaving a command out; a robot cannot guess what you did not say.' },
    ],
    quiz: [
      q({ id: 'm13h1d1-q1', prompt: 'Which order is right for filling a glass with water without spilling?', options: ['Take the glass, turn on the tap, fill, turn off the tap', 'Turn off the tap, fill, take the glass, turn on the tap', 'Fill, take the glass, turn on the tap, turn off', 'Turn on the tap, turn off, take the glass, fill'], answer: 0, explanation: 'The glass must be in your hand before the water runs, and the tap must close once it is full. When the order breaks, the result breaks too.', skills: ['rg-algoritma'] }),
      q({ id: 'm13h1d1-q2', prompt: 'In the robot game you said "take the pencil" but the robot could not find it. What do you do?', options: ['Get angry with the robot', 'Say step by step where the pencil is and how to take it', 'Say the robot is broken', 'Say nothing'], answer: 1, explanation: 'A robot only does the commands it is given. We complete the missing commands.', skills: ['rg-algoritma', 'rg-hata-ayikla'] }),
      q({ id: 'm13h1d1-q3', prompt: 'What is an algorithm?', options: ['Ordered instructions that explain a job step by step', 'A computer game', 'A very fast robot', 'A song'], answer: 0, explanation: 'An algorithm is a list that splits a job into steps done in order. When you arrange cards, you are writing an algorithm.', skills: ['rg-algoritma'] }),
    ],
  },
  {
    title: 'Pattern detective',
    problem: 'Red, blue, red, blue, red... What colour comes next? How did you know?',
    contentMd: `## Getting ready
Coloured pencils, paper, a few buttons or stones of different colours. No screen is needed.

## Activity
1. **Clap pattern.** The teacher does: clap, snap, clap, snap. The class does the next one together. Then try a new pattern: clap, clap, snap, clap, clap, snap...
2. **Bead row.** Draw a pattern of coloured circles on paper (for example red, blue, blue, red, blue, blue). Your neighbour guesses the next three circles.
3. **The repeating part.** Every pattern has a small part that repeats: *red, blue, blue*. Let us call it the **pattern unit**. Draw a frame around the unit in your pattern.
4. **Mistake hunt.** The teacher writes a faulty pattern on the board: ▲ ● ▲ ● ● ▲ ●. Who finds the mistake? What should it be?
5. **Shortcut.** Saying "2 times: clap, snap" is shorter than writing it all. Computers write repeats this way too: a **repeat** command. Write your own pattern briefly as "repeat ... times".

## For the teacher and parent
Patterns are what computers like best: writing repeated jobs in a short way. A child who can answer "why does it continue like this?" has understood the pattern. Finding a faulty pattern is the first step of debugging.`,
    question: 'Which part of a pattern repeats? When you find it, how do you guess the next one?',
    concepts: [
      { term: 'Pattern', definition: 'A sequence of shapes, colours, sounds or moves that repeats in a set way.', example: 'Red, blue, red, blue...', pitfall: 'Thinking a pattern is random; every pattern has a rule.' },
      { term: 'Pattern unit', definition: 'The smallest part of a pattern that repeats itself.', example: 'Red, blue, blue is one unit.', pitfall: 'Cutting the unit in the wrong place; then the guess is wrong too.' },
      { term: 'Repeat', definition: 'Doing the same commands several times.', example: '3 times: clap, snap.', pitfall: 'Writing repeated jobs out in full every time; they can be written short.' },
    ],
    quiz: [
      q({ id: 'm13h1d2-q1', prompt: 'In the pattern 🔴🔵🔴🔵🔴, which colour comes next?', options: ['Red', 'Blue', 'Green', 'Yellow'], answer: 1, explanation: 'Red and blue go in turn. After red comes blue.', skills: ['rg-oruntu'] }),
      q({ id: 'm13h1d2-q2', prompt: 'Which is the repeating unit of ▲ ● ● ▲ ● ● ▲ ...?', options: ['▲', '▲ ●', '▲ ● ●', '● ● ▲ ●'], answer: 2, explanation: 'Three shapes repeat in the same order: ▲ ● ●. That is the unit.', skills: ['rg-oruntu'] }),
      q({ id: 'm13h1d2-q3', prompt: 'What is the benefit of writing "3 times: clap, snap"?', options: ['It is shorter and tidier', 'It is done much slower', 'It has no benefit', 'The snap sound disappears'], answer: 0, explanation: 'A repeat command saves you from writing the same job out again every time.', skills: ['rg-oruntu', 'rg-algoritma'] }),
    ],
  },
  {
    title: 'Walking a robot with direction commands',
    problem: 'Can you take a friend with closed eyes to the star by saying only "forward", "turn right", "turn left"?',
    contentMd: `## Getting ready
Make a 4x4 grid on the floor with masking tape, or draw 4x4 squares on paper. A toy or a button is the robot; put a star (or a small piece of paper) on one square.

## Activity
1. **Commands.** The robot knows only three commands: **Forward** (one square), **Turn right** (a quarter turn on the spot), **Turn left**. A robot facing forward that turns right faces its right hand.
2. **Body robot.** A friend is the robot on the grid. The star is two squares ahead: the commands are *Forward, Forward*. Did the robot do it? Now put the star to the right. Which commands do you need?
3. **Write first, then run.** Write the commands on paper with arrows (↑ forward, ↱ turn right, ↰ turn left). Then your friend does them in the order you wrote. If it failed, do **debugging**: which command is wrong, and why?
4. **Obstacle.** Put an obstacle (a book) in the middle of the grid. The robot must reach the star without bumping into it.
5. **Reverse.** To bring the robot back to where it started, write the commands backwards: the reverse of the first command comes last.

## For the teacher and parent
Mixing up right and left is very natural at this age; let the child try with their own body first (right hand, left hand). The one who walks as the robot sees at once that the result changes when the order changes. This lesson firms up the idea of ordered commands, the base of on-screen block coding, through paper and body.`,
    question: 'The robot was facing one way, you said "turn right". Which way does it face now? If you then say "forward", where does it go?',
    concepts: [
      { term: 'Direction command', definition: 'A command that tells the robot where to go: forward, turn right, turn left.', example: 'Forward, Forward, Turn right, Forward.', pitfall: 'Mixing up turning right with sliding right; a turn changes direction on the spot and does not move.' },
      { term: 'Debugging', definition: 'Finding the wrong command in a program and fixing it.', example: 'The robot passed the star; there was one Forward too many.', pitfall: 'Rewriting everything; finding the faulty step is enough.' },
      { term: 'Grid', definition: 'A map made of equal squares; the robot moves square by square.', example: 'A 4x4 squared paper.', pitfall: 'Thinking the robot can skip two squares in between; each Forward moves one square.' },
    ],
    quiz: [
      q({ id: 'm13h1d3-q1', prompt: 'The robot faces right. Commands: Forward, Turn right, Forward. Where does the robot end up?', options: ['One square to the right', 'Two squares to the right', 'One square right, one square down', 'One square right, one square up'], answer: 2, explanation: 'Forward takes it one square right. Turning right makes it face down. Forward takes it one square down.', skills: ['rg-yon'] }),
      q({ id: 'm13h1d3-q2', prompt: 'The robot went one square past the star. What do we do?', options: ['Delete the whole program', 'Find the faulty step and remove one Forward', 'Move the star', 'Get angry with the robot'], answer: 1, explanation: 'Debugging means finding the faulty step. Here one Forward was too many.', skills: ['rg-hata-ayikla', 'rg-yon'] }),
      q({ id: 'm13h1d3-q3', prompt: 'A robot facing forward does the command "Turn right". What happens?', options: ['It slides one square right', 'It turns on the spot and faces right', 'It goes backwards', 'It does not move'], answer: 1, explanation: 'A turn command does not move the robot forward; it only changes the way it faces.', skills: ['rg-yon'] }),
    ],
  },
  {
    title: 'Project: How does a machine learn? A sorting game',
    problem: 'A new animal card came: "winged, small, sings". How does a machine learn whether it is a bird or a cat?',
    contentMd: `## Getting ready
Animal cards (8-10; drawn or printed): cat, dog, bird, fish... A pencil and two boxes or two sheets of paper for two groups such as "Lives at home" and "Lives in nature". No screen is needed.

## Activity
1. **Show the machine examples.** The teacher plays the "machine". You show the cards one by one and say: "this is a *cat*, this is a *bird*". These names are **labels**. The machine does not ask you for a rule; it works out what looks like what from the examples.
2. **Few examples, many examples.** First show only 2 cards, then let the "machine" look at a new card and guess. Was it wrong? Now show 6 cards and try again. Does the guess get better as the examples grow?
3. **Missing examples.** Show the machine only small birds, then give a big eagle card. Can the machine say "bird"? Why do varied examples matter?
4. **Wrong label.** Label one card wrong on purpose (say "bird" for the "dog" card). What does the machine learn? A wrong label misleads the machine.
5. **Project: your own game.** Choose two groups (for example "round" and "pointed" shapes, or "sweet" and "salty" foods), label 6 example cards and teach a friend, then test with a new card.
6. **Final decision.** When the machine is wrong, who checks? Talk about it as a class: the machine only looks at examples; a person checks what is right.

## For the teacher and parent
This lesson is the screenless introduction to the idea that AI learns from examples. The machine does not think; it looks for likeness to the labelled examples it has. Briefly remind the rule of not sharing personal information (address, school name, photo).`,
    question: 'What happens if we show the machine few examples, and all of the same kind? Why do we need varied examples?',
    concepts: [
      { term: 'Learning from examples', definition: 'Catching a pattern by looking at examples instead of writing a rule.', example: 'Learning to recognise a cat by looking at many cat pictures.', pitfall: 'Thinking the machine understands like a person; it looks for likeness.' },
      { term: 'Label', definition: 'The right name or answer of an example.', example: 'The word "cat" under a cat picture.', pitfall: 'Thinking the machine knows the label by itself; people usually add it.' },
      { term: 'Varied examples', definition: 'Many examples that show different cases.', example: 'Small, big, colourful and plain birds.', pitfall: 'Thinking the machine will learn everything from few examples of one kind.' },
    ],
    quiz: [
      q({ id: 'm13h1d4-q1', prompt: 'What are the names you say to the machine, like "this is a cat, this is a bird", called?', options: ['Labels', 'A game', 'Electricity', 'A screen'], answer: 0, explanation: 'The right name of an example is a label. The machine learns from example and label pairs.', skills: ['rg-ornek-ogren'] }),
      q({ id: 'm13h1d4-q2', prompt: 'The machine was shown only small birds. What can happen when a big eagle comes?', options: ['It always knows', 'It may not know that it is a bird', 'It makes no guess and shuts down', 'It cannot possibly call it a cat'], answer: 1, explanation: 'The machine only recognises things that look like the examples it saw. Varied examples must be shown.', skills: ['rg-ornek-ogren'] }),
      q({ id: 'm13h1d4-q3', prompt: 'The machine made a mistake. Who should make the final decision?', options: ['The machine', 'A person, because they can check what is right', 'Nobody', 'Another machine'], answer: 1, explanation: 'A machine guesses from examples and can be wrong. In important matters the final decision belongs to a person.', skills: ['rg-ornek-ogren', 'rg-hata-ayikla'] }),
    ],
  },
]
