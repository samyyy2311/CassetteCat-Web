<p align="center">
  <img src="assets/icon.png" width="112" height="112" alt="CassetteCat icon" />
</p>

<h1 align="center">CassetteCat Web</h1>

<p align="center">
  <strong>CassetteCat in your browser, for the music on your own Subsonic or Jellyfin server. No account with us.</strong>
</p>

<p align="center">
  Android app: <a href="https://github.com/samyyy2311/CassetteCat">CassetteCat for Android</a> · Desktop app: <a href="https://github.com/samyyy2311/CassetteCat-Desktop">CassetteCat Desktop</a>
</p>

<p align="center">
  Website: <a href="https://cassettecat.caffeinelabs.in">cassettecat.caffeinelabs.in</a> · Community: <a href="https://discord.gg/5Ejyj72uUk">Discord</a>
</p>

---

## Status

CassetteCat Web is in early development and can't play music yet. It's planned to:

- play your library from a Subsonic, OpenSubsonic or Jellyfin server, with a queue, lyrics and Instant Mix;
- send what you play to your server and to ListenBrainz, and keep a Listening Record in your browser;
- control CassetteCat Desktop from any phone, including an iPhone.

Your server address, password and listening history stay in your browser. There's nothing to sign up for.

---

## Building from source

You need Node.js 24 or newer.

```bash
npm install
npm run dev
npm run check
npm run build
```

`npm run build` writes the site to `dist/`, which any static web server can host.

---

## Contributing

Bug reports, ideas and pull requests are welcome.

---

## License

CassetteCat Web is licensed under the [GNU General Public License v3.0 or later](LICENSE). Third-party libraries, fonts and assets keep their own licenses.
