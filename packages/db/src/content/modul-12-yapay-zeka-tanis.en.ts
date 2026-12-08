import type { LessonTextEn, QuizQuestion } from './types'

const q = (x: Omit<QuizQuestion, 'kind'> & { kind?: QuizQuestion['kind'] }): QuizQuestion => ({ kind: 'mcq', ...x })

/** English text of the "Meet AI" module, lesson by lesson (same order as the Turkish module). */
export const modul12En: LessonTextEn[] = [
  {
    title: 'Rule or example?',
    problem: 'Your phone recognises the cat in a photo. Did a programmer write "if the ears are pointy, it is a cat"?',
    contentMd: `## Getting ready
A notebook and pencil are enough. You only need the computer at the end to open the scene.

## Activity
1. **A hand-written rule.** Think about the rule "an e-mail is junk if it contains the word *free*". Write three normal e-mail sentences (like "Notes about the free lunch meeting"). Which one does the rule catch by mistake? A rule often misses the exceptions of real life.
2. **Learning from examples.** This time, do not write a rule. Put a **label** on 10 e-mail sentences: "junk" or "normal". The machine looks at these labelled examples and works out for itself which words are close to which group. This is what artificial intelligence does: we do not write the rule, we give the examples.
3. **Which is which?** Sort these jobs into two columns, *done with rules* / *learned from examples*: (a) a program that works out a times table, (b) finding which digit a handwritten photo shows, (c) checking the time for the school bell, (d) guessing whether you will like a song.
4. On the platform, open the **Machine learning** section and the **Spam filter with naive Bayes** scene. The filter counts the words in labelled e-mails. Just watch, and write one sentence: who wrote the rule of the filter?

## For the teacher and parent
The aim is to correct the "AI thinks" misunderstanding: the machine catches a pattern in the examples with numbers. There is no need to read the code; explaining the charts above the scene is enough.`,
    question: 'What is the difference between teaching a machine with rules and teaching it with examples? Which would you choose, and when?',
    concepts: [
      { term: 'Rule', definition: 'A "if this, do that" instruction written step by step by a person.', example: 'A number ending in 5 is divisible by 5.', pitfall: 'Thinking you can write a rule for every case; real life has many exceptions.' },
      { term: 'Artificial intelligence (machine learning)', definition: 'A program that finds the pattern from examples instead of having the rule written by hand.', example: 'A filter that separates junk mail after looking at thousands of labelled e-mails.', pitfall: 'Thinking the machine understands like a person; it only catches the numeric pattern in the examples.' },
      { term: 'Label', definition: 'The right answer of an example: "cat", "junk", "normal".', example: 'The word "cat" written under a photo is a label.', pitfall: 'Thinking the machine knows the label by itself; people usually add it.' },
    ],
    quiz: [
      q({ id: 'm12h1d1-q1', prompt: 'Which is the best example of a job for AI that learns from examples?', options: ['Adding two numbers', 'Ringing the bell at 8 o\'clock', 'Finding from a face photo that the person is smiling', 'Sorting a list from small to large'], answer: 2, explanation: 'It is very hard to write an exact rule that describes a smile; learning from thousands of labelled photos is easier. The other jobs have clear rules.', skills: ['yz-kural-ornek'] }),
      q({ id: 'm12h1d1-q2', prompt: 'In machine learning, what does a "label" mean?', options: ['The known right answer of an example', 'The name of the program', 'The speed of the computer', 'The colour of the button on the screen'], answer: 0, explanation: 'A label is the right answer of an example (for instance "cat"). The machine learns by looking at pairs of examples and labels.', skills: ['yz-etiketli-veri'] }),
      q({ id: 'm12h1d1-q3', prompt: 'An AI app gave you a piece of information. What is the best thing to do?', options: ['It is always right, I accept it at once', 'If it matters, I also check it in another source', 'If it makes a mistake, the machine is broken', 'I never look at any AI answer'], answer: 1, explanation: 'AI uses patterns in examples and can be wrong. Checking important information is part of responsible use.', skills: ['yz-sorumlu'] }),
    ],
  },
  {
    title: 'Nearest neighbour: look at the similar ones',
    problem: 'Which club will a new student join? Your first idea might be to look at friends who are like them. Can a machine do the same?',
    contentMd: `## Getting ready
Open the **Machine learning** section in the browser and find the **k nearest neighbours (k-NN)** scene. In the scene, objects measured with two numbers (hue and brightness) are drawn as points.

## Activity
1. Look at the colours of the points in the scene: each colour is a type of object. Why are points of the same colour close to each other?
2. To find out which object a new measurement is, the **vote of the k nearest points** is counted. Set the **k** setting in the scene to 1, then 5, then a larger value. Each time, write how the region borders change.
3. When **k = 1**, a single noisy point can spoil the border. With larger k values the borders get smoother. Why might a k that is too small or too large be a bad idea? Write one sentence.
4. Look at the test accuracy in the scene. At which k value is it highest? Write the value you found in your notebook.

## For the teacher and parent
This lesson shows the idea "the model is the data itself". The scene has code; at this age there is no need to read it. Changing the settings and looking at the result is enough.`,
    question: 'Why do the predictions change when you change k in the k nearest neighbours method?',
    concepts: [
      { term: 'Nearest neighbour', definition: 'A method that chooses a class by looking at the old examples most similar (nearest) to the new example.', example: 'If the new object is closer to the blue points, it is called a "blue object".', pitfall: 'Trusting only the single nearest point; it may be wrong or unusual.' },
      { term: 'k', definition: 'The number that decides how many neighbours vote.', example: 'If k = 5, the nearest 5 points vote.', pitfall: 'Thinking "the larger k is, the better"; a k that is too large mixes different groups.' },
      { term: 'Test data', definition: 'Separate examples that are not used in training, and that the model is checked on afterwards.', example: 'Learn from 90 examples, check with 45.', pitfall: 'Checking a model with the examples it learned from and thinking it is great; memorising and learning get mixed up.' },
    ],
    quiz: [
      q({ id: 'm12h1d2-q1', prompt: 'How is a new example classified in the nearest neighbour method?', options: ['A random class is chosen', 'A new example can never be classified', 'The class of the majority of its nearest examples is chosen', 'It always goes to the biggest group'], answer: 2, explanation: 'The k examples nearest to the new example are found, and the class with the most votes becomes the prediction.', skills: ['yz-komsu'] }),
      q({ id: 'm12h1d2-q2', prompt: 'When k = 1, what can a single wrongly labelled point do?', options: ['It has no effect', 'It can spoil the predictions around it', 'It deletes all the points', 'It stops the scene'], answer: 1, explanation: 'When k = 1 only the single nearest point decides; if it is wrong, the new examples around it are classified wrongly too.', skills: ['yz-komsu', 'yz-veri-kalitesi'] }),
      q({ id: 'm12h1d2-q3', prompt: 'Why is test data kept separate from training data?', options: ['So that it does not take up more space', 'So the model can be checked on examples it has not seen before', 'So that training finishes faster', 'So that labels do not get mixed up, by deleting them all'], answer: 1, explanation: 'Checking with new examples shows whether the model memorised or really learned.', skills: ['yz-etiketli-veri'] }),
    ],
  },
  {
    title: 'Good data, good model; bad data, bad model',
    problem: 'What does a spam filter do with Turkish mail if it was trained only with English e-mails?',
    contentMd: `## Getting ready
In the **Machine learning** section, open the **Spam filter with naive Bayes** scene.

## Activity
1. In the scene the filter gives each word a score: above zero points to junk mail, below zero to normal mail. Which words get the strongest score? Write three of them in your notebook.
2. **Lower** the **spam threshold** in the scene. More e-mails count as junk; at the same time normal mails may wrongly fall into the junk box. Raise the threshold: this time junk mail may slip through. Make a table of both cases: *low threshold* / *high threshold* and *which mistake grows*.
3. **Thinking question.** What would happen with messages between friends if the filter had been trained only with a company's official letters? Or if it had seen very few junk examples?
4. Write 6 labelled examples for your own class: 3 normal and 3 junk. Swap with another student and check whether there is an example where you say "I am not sure" about each other's labels. Labelling is human work and can contain mistakes.

## For the teacher and parent
The heart of this lesson is data quality and two kinds of mistake: a false alarm (thinking normal mail is junk) and a miss (thinking junk is normal). Which mistake is worse depends on the job; that is a value decision.`,
    question: 'If a model is trained only with the data of a certain group of people, why can it be unfair to other groups?',
    concepts: [
      { term: 'Training data', definition: 'The labelled examples the model looks at to learn.', example: '300 labelled e-mails.', pitfall: 'Thinking "the more data, the better"; variety and correct labels are needed too.' },
      { term: 'Data bias', definition: 'When the data has few or none of some cases, so the model works badly on them.', example: 'A model trained only with daytime photos cannot recognise night.', pitfall: 'Thinking bias comes from the "intention" of the machine; its source is usually the data.' },
      { term: 'Threshold', definition: 'The score limit a model must pass to say "yes".', example: 'When you lower the threshold, more e-mails count as junk.', pitfall: 'Thinking there is only one right threshold; it is chosen by which mistake is worse.' },
    ],
    quiz: [
      q({ id: 'm12h1d3-q1', prompt: 'If we lower the spam threshold too much, which mistake grows?', options: ['Normal mail being counted as junk', 'The screen going dark', 'No mistakes are left', 'The filter forgetting to count words'], answer: 0, explanation: 'When the threshold drops, the filter says "junk" more easily; so normal mail can fall into the junk box by mistake.', skills: ['yz-hata-turleri'] }),
      q({ id: 'm12h1d3-q2', prompt: 'Why does a model trained only with photos taken in the daytime struggle with night photos?', options: ['Because a night photo is heavier', 'Because the model never saw night', 'Because computers slow down at night', 'Because labels get deleted at night'], answer: 1, explanation: 'A model learns only the patterns in the examples it saw in training; it can be weak on a case it never saw.', skills: ['yz-veri-kalitesi'] }),
      q({ id: 'm12h1d3-q3', prompt: 'What does a model trained with wrongly labelled data do?', options: ['It fixes the mistakes by itself', 'It also learns the wrong pattern', 'It learns nothing and stops', 'It runs faster'], answer: 1, explanation: 'The model takes the labels as correct. If a label is wrong, the model learns a wrong pattern too; that is why checking the data matters.', skills: ['yz-veri-kalitesi', 'yz-etiketli-veri'] }),
    ],
  },
  {
    title: 'Project: My own small classifier and responsible use',
    problem: 'An AI made a suggestion. Do you have to follow it, or is the decision yours?',
    contentMd: `## Getting ready
In the **Machine learning** section, open the **Recommender: which robot project suits you?** scene. Keep your notebook next to you.

## Activity
1. **Your own classifier (on paper).** Choose a topic, for example "which animal?" For each example decide two numbers (for instance height and weight) and give each example a label. Write 8 examples. Give the two numbers of a new 9th animal and guess its label by looking at the nearest 3 examples. This is the nearest neighbour method.
2. **The recommender scene.** In the scene, lower the number of hidden dimensions to 1, then raise it. How does the system change its recommendations? Write the results briefly. Even if a system recommends something, it does not ask "what do you want".
3. **Responsible use list.** Answer these four questions in your own sentences: (a) What data might this system have been trained with? (b) What kind of mistake can it make? (c) What do I check before trusting this output? (d) What information do I not write into this system: my name, my school, my address, my photo?
4. Compare your lists with a friend in class. Write the 3 shared rules on the board together.

## For the teacher and parent
This lesson is a project. The rule of not sharing personal data with AI tools must be talked about. When a child builds their own classifier on paper, they understand what the machine does even without a screen.`,
    question: 'If an AI gives you a suggestion, who should make the final decision, and why?',
    concepts: [
      { term: 'Recommender system', definition: 'An AI that looks at past choices and ranks things that may suit you.', example: 'A system that lists videos as "you may like this too".', pitfall: 'Thinking the suggestion is the best choice for you; it only brings forward similar patterns.' },
      { term: 'Personal data', definition: 'Information that identifies you: your real name, school, address, photo.', example: 'Writing the name of your school into an app.', pitfall: 'Sharing small-looking details; together they are enough to find you.' },
      { term: 'Final decision with a person', definition: 'In important matters the output of a machine is a suggestion; the decision belongs to a person.', example: 'Even if an AI suggested a homework source, you check that it is correct.', pitfall: 'Thinking it is true because a machine said it.' },
    ],
    quiz: [
      q({ id: 'm12h1d4-q1', prompt: 'Which one should you not write into an AI app?', options: ['A colour you like', 'Your home address and the name of your school', 'Which subject you want to study', 'A riddle question'], answer: 1, explanation: 'A home address and a school name are personal data; they help someone find you. Do not write them to anyone or into any system without knowing.', skills: ['yz-sorumlu'] }),
      q({ id: 'm12h1d4-q2', prompt: 'You have the height and weight of a new animal. Of the nearest 3 examples, two are "cat" and one is "dog". What is the prediction?', options: ['Dog', 'Cat', 'Unclear, no prediction can be made', 'Bird'], answer: 1, explanation: 'Two of the 3 neighbours vote "cat", so the majority says "cat".', skills: ['yz-komsu'] }),
      q({ id: 'm12h1d4-q3', prompt: 'A recommender keeps showing you the same kind of video. What is a possible reason?', options: ['There are no other videos left in the world', 'The system brings forward whatever looks like the pattern of your past choices', 'The phone is broken', 'The AI knows you personally'], answer: 1, explanation: 'Recommenders rank what resembles the pattern of your past clicks. Looking for other things is your decision.', skills: ['yz-veri-kalitesi', 'yz-sorumlu'] }),
    ],
  },
]
