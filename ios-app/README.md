# Top Shelf for iPhone and iPad

The game from the TopShelf repo, packed as an iOS app with Capacitor 9. Everything runs on the device, with no internet needed.

## Build it (on a Mac with Xcode, and Node 24 or newer)

1. Download the whole TopShelf repo. This folder uses the game files next to it.
2. In this folder run `npm install`, then `npm run sync`.
3. Open `ios/App/App.xcodeproj` in Xcode.
4. Click **App**, then **Signing & Capabilities**, and pick your team.
5. Plug in your iPhone, choose it at the top, and press Run.

After any change to the game, run `npm run sync` again.

To send it to Apple: in Xcode choose **Product > Archive**, then **Distribute App**.

## Good to know

- App ID: `com.victorianuestra.topshelf`. It can't be changed after the first upload, so change it now if you want another
  (`capacitor.config.json` and the Xcode project).
- Needs iOS 16.4 or newer. Works on iPhone and iPad, upright or sideways.
- The first launch asks if the player is 21 or older. The website doesn't.
- The **iPhone test build** in the repo's Actions tab builds the app on GitHub's Macs and takes screenshots.
