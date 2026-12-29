# Getting started

1. Install [Node.js](https://nodejs.org) 20.12 or newer.
2. In a terminal:

   ```sh
   npm install -g @triooo/makevid
   makevid install
   ```

   The second command lists the agents it found. Choose with the space bar and confirm with Enter.
3. Open a new session of your agent and ask:

   > Create a promotional video of my website, acme.example.

The first time, makevid may need a browser or ffmpeg. It says what, how big and from where, and waits for your answer. To have that ready before, run `makevid setup`.

When the video is ready, the agent says where the MP4 is, normally in `~/makevid/<project>/out`. Listen to it before posting: the agent sees the video, but does not hear it.

## More requests

- "Create a 20-second Instagram Reel showing the new features in LocDev."
- "Record my application running on localhost:3000 and create a product demo."
- "Create a cinematic showcase of my Android application."
- "Generate a release video from the latest changelog."
- "Change the opening, make the transitions smoother and export it for YouTube Shorts."

Next: [skills](skills.md), and [the README](../README.md) for colours, fonts, formats and what can be filmed.
