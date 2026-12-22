# Worlds, portals, structure

## Structure of a video
| Part | What it does |
|---|---|
| Hook | The first second is already action, with the hero in it. Say the problem with a picture |
| The run (optional) | 5 to 15 seconds without voice: one unbroken chase through many materials. End in sudden silence, then one clean sound |
| What it is | The hero on its plinth, calm and clear |
| Worlds | One world per phrase. Each one *does* its verb: spin, bounce, float, ride |
| Pull back | Every world was a globe on a shelf |
| Features | The real screen and the 3D world do the same thing at the same moment |
| Close | The shelf lights up in waves, the hero becomes the mark |

## Worlds in the example film
Paper grid, pinball, brass clockwork, billiards, black ice, lava lamp, gumball chute, teddies, aquarium, solar system, vinyl, Newton's cradle, balloons, Ferris wheel, road, zen sand, and 32 miniatures in globes (`studio/src/s7`).

## Portals that worked
- An app marble clears to glass, with the next room inside it.
- The hero rolls onto a teddy's button eye, and the eye opens into water.
- A bubble swells over the lens, with a sun lighting up inside it.
- A planet's grooved ring becomes the grooves of a record.
- A pendulum string lets go, and the ball is a balloon.
- A flipper fires the hero into the lens: the world changes inside its red.

## Lessons that cost a round
- Clear glass vanishes on paper: draw a dark edge and keep a dark side in the environment.
- Put motion blur in the engine (many passes over an open shutter), not in smeared copies.
- Bake ball physics to a file. Frames are drawn in any order.
- A rolling character shows its back: let it slide or turn so the face is seen when it matters.
- Cut text and digits from props early; they are hard to remove later.
