# LilyPad

**LilyPad** is a serene, asynchronous Bible study web app for small groups, friends, and families to gather around Scripture at their own pace.

Live site: [https://lilypad.yoip.io](https://lilypad.yoip.io)

## Features

- **Study Groups & Invitations**: Create private study groups with custom banner themes, shareable invite links (`/join/:code`), invite code rotation, and email invitations.
- **Discussion Topic Creator**:
  - **Scripture Passage Selector Widget**: Browse or search all 66 books of the Bible (OT/NT), choose chapter and verse range, select a translation (WEB, KJV, ASV, BBE, YLT) with live lookup, or paste custom translations (ESV, NIV, NLT, etc.). Attach multiple passages to a single topic.
  - **Freeform Text Editor**: Formatting toolbar (headings, bold, italic, lists, blockquotes, study prompt template) with live Markdown preview.
  - **Media Attachments**: Upload images or audio directly to Supabase Storage (`topic-media`), or embed YouTube/Vimeo videos and external media URLs with captions.
  - **Study Links**: Curate reference links (BibleProject, commentaries, sermons, articles) with titles and notes.
- **Async Discussions**: Reply with reflections and optional cited verses, pin key topics, and respond with encouragement reactions (Amen, Insightful, Encouraged, Praying).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Supabase (Auth, Postgres with Row-Level Security, Storage)
- **Deployment**: GitHub Actions -> GitHub Pages (`lilypad.yoip.io`)

## Local Development

```bash
npm install
npm run dev
```

Optional environment variables (defaults are pre-configured for the LilyPad Supabase project):

```env
VITE_SUPABASE_URL=https://dftnmpmdggvsspsfpktp.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```
