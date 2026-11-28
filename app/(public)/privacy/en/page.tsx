import type { Metadata } from "next";
import Link from "next/link";
import { Shield } from "lucide-react";
import PolicySection from "../PolicySection";
import { pageMeta } from "@/lib/seo";

// English version of /privacy — the App Store Connect privacy URL for the English locale.
// Keep in sync with the Arabic page and App Store "App Privacy".
export const metadata: Metadata = pageMeta({
  title: "Privacy Policy",
  description: "Privacy Policy for Hala (ChatHala) — what we collect, how we use and protect it, and when we delete it.",
  path: "/privacy/en", languages: { "ar": "/privacy", "en": "/privacy/en" },
});

export default function PrivacyPageEn() {
  return (
    <div dir="ltr" lang="en" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-left">
      <div className="text-center mb-12">
        <div className="w-16 h-16 rounded-2xl gradient-bg mx-auto flex items-center justify-center mb-4">
          <Shield size={32} className="text-white" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black mb-4">Privacy Policy</h1>
        <p className="text-text-muted">Last updated: November 28, 2026</p>
        <Link href="/privacy" className="text-accent-pink hover:underline text-sm" lang="ar">
          النسخة العربية
        </Link>
      </div>

      <div className="prose-custom space-y-8">
        <PolicySection ltr title="Introduction">
          <p>
            At Hala (ChatHala) we respect your privacy and are committed to protecting your data. This policy
            explains what information we collect, how we use and protect it, and when we delete it.
          </p>
        </PolicySection>

        <PolicySection ltr title="1. Information We Collect">
          <p><strong>Information you provide:</strong></p>
          <ul>
            <li><strong>Account data:</strong> email and password, or your Apple or Google account if you sign in with them.</li>
            <li><strong>Date of birth:</strong> to verify you are 18 or older.</li>
            <li><strong>Profile:</strong> display name, photos, gender, country, bio, and interests.</li>
            <li><strong>Content:</strong> text and voice messages, photos and videos in chats, and the stories you post.</li>
            <li>
              <strong>Location:</strong> with your permission, to show people near you and to share your location
              in a chat (once, or live for a period you choose while you use the app).
            </li>
          </ul>
          <p><strong>Information collected automatically:</strong></p>
          <ul>
            <li><strong>Device and usage:</strong> device type, operating system, app version, IP address, sign-in times, and in-app interactions such as likes and profile visits.</li>
            <li><strong>Device identifiers:</strong> an app-specific identifier we use to protect the platform, enforce bans on violating accounts, and prevent two accounts on the same device from playing each other in game competitions.</li>
            <li><strong>Crash and performance reports:</strong> to fix technical issues.</li>
          </ul>
          <p>
            <strong>Device permissions:</strong> we access the camera, microphone, photo library, or location only
            with your permission, and you can revoke it at any time in your device settings.
          </p>
        </PolicySection>

        <PolicySection ltr title="2. How We Use Your Information">
          <ul>
            <li>To provide messaging, dating, and stories features</li>
            <li>To show people near you and suggest relevant profiles</li>
            <li>To verify users are 18 or older</li>
            <li>To send notifications about your account and chats</li>
            <li>To manage your Hala+ subscription</li>
            <li>To keep users safe, prevent fraud and abuse, and review reports</li>
            <li>To improve app performance and fix crashes</li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="3. What Other Users Can See">
          <ul>
            <li>Your profile, photos, and stories, according to the privacy settings you choose.</li>
            <li>Your online status, last seen, and whether you are in a chat right now — you can hide these in privacy settings.</li>
            <li>When you post a story, you see how many people viewed it and took screenshots; Hala+ subscribers see who viewed their stories.</li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="4. Messages and Chats">
          <p>
            We respect the privacy of your chats. We do not sell your messages or share them with anyone for
            marketing. Messages are stored on our servers so you can access them from your devices.
          </p>
          <p>
            <strong>Automated screening:</strong> to protect users, text messages and published text are
            automatically screened for promotion of outside accounts or services and for banned words. Violating
            content may be hidden from the recipient and recorded as a violation on the account.
          </p>
          <p><strong>Human review:</strong> our team views chats only:</p>
          <ul>
            <li>When a report is submitted — the reported messages or media are reviewed</li>
            <li>When required by a court order or an official request from a competent authority</li>
            <li>When a violation such as sharing external accounts or phone numbers is detected automatically — only the blocked message is reviewed</li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="5. Disappearing Media and Stories">
          <ul>
            <li>
              <strong>Disappearing photos and videos</strong> disappear for the recipient after viewing or 24 hours
              after sending, and <strong>stories</strong> disappear for others 24 hours after posting.
            </li>
            <li>
              <strong>Your story archive:</strong> if &ldquo;Save my stories to archive&rdquo; is on (it is on by default and
              you can turn it off from the archive screen), each story is kept after it ends in a private archive only you
              can see, and stays on our servers until you delete it &mdash; one story at a time or the whole archive &mdash;
              or delete your account. A story you delete before it ends is not archived.
            </li>
            <li>
              <strong>Highlights:</strong> a story you add to a highlight on your profile stays visible after 24 hours to
              whoever could see it (everyone, or friends only), and is kept in your archive for that purpose even if the
              archive is off, until you remove it from the highlight and delete it from your archive. It remains subject to
              reports and moderation like any story.
            </li>
            <li>
              <strong>Hala+</strong> subscribers may reopen a disappearing photo or video <strong>once</strong> within{" "}
              <strong>10 minutes</strong> of first viewing it, if the sender allowed this when sending, and the sender
              is notified of the reopen. During that time the file stays on our servers, then it is handled like any
              other expired disappearing media.
            </li>
            <li>
              After they end, we keep a protected copy, accessible only to our moderation team, for{" "}
              <strong>30 days</strong> to review reports. It is then permanently and automatically deleted — except
              content tied to a report under review, which is deleted once the report is closed.
            </li>
            <li>
              <strong>Automatic check of public photos:</strong> story photos and profile photos are checked
              automatically on our own servers for nudity before they are posted, without sending them to any third
              party. A photo that is flagged is not posted, and we keep a copy that only our moderation team reviews,
              for up to <strong>90 days</strong>, then it is deleted. Chat photos are not checked on our servers; if you
              turn on “Sensitive Content Warning” on your device, your device itself blurs sensitive photos you receive.
            </li>
            <li>
              We try to block screenshots of disappearing media and notify story owners of screenshots, but photos
              taken with another device cannot be prevented — share responsibly.
            </li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="6. Games (Hala Ludo)">
          <ul>
            <li>
              <strong>Your results and stats:</strong> we store your match results (players, winner, places) and your
              stats such as matches played, wins, stars and rank, as well as your coin and gem balance.
            </li>
            <li>
              <strong>What other players see:</strong> in a match and on your player card: your name, photo, country,
              join date, stats and rank. On the public weekly leaderboard: your name, photo, stars and position.
            </li>
            <li>
              <strong>Match chat:</strong> messages are scanned automatically like chats (outside promotion and banned
              words) and violating ones are rejected. We keep each match's latest messages with its record to review
              reports and moderate.
            </li>
            <li>
              <strong>Coins and gems</strong> are in-game currency only: they cannot be exchanged for money or
              transferred to others. Purchases are processed by Apple, and if you get a refund from Apple, what that
              purchase granted is removed from your balance.
            </li>
            <li>
              <strong>Rewarded ads:</strong> if you choose to watch an ad for a reward, we send Google AdMob your
              account ID with us and a viewing token, so it can confirm to our server that you finished it before the
              reward is granted.
            </li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="7. Sensitive Content">
          <p>
            If you turn on Sensitive Content Warning in iOS settings, the app blurs sensitive photos and videos you
            receive. This check runs <strong>only on your device</strong> using Apple technology; no content is sent
            to us or anyone else.
          </p>
        </PolicySection>

        <PolicySection ltr title="8. Third-Party Services">
          <p>We use the following services, each with its own privacy policy:</p>
          <ul>
            <li><strong>Google Firebase:</strong> push notifications and crash reports</li>
            <li><strong>Google AdMob:</strong> displaying ads in the app</li>
            <li><strong>Google AdSense:</strong> displaying ads on the public pages and articles of the website</li>
            <li><strong>Apple and Google:</strong> sign in with their accounts (if you choose)</li>
            <li><strong>Apple App Store:</strong> subscription and payment processing — we never see your card details</li>
            <li><strong>Cloudflare:</strong> server protection and faster content delivery</li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="9. Advertising">
          <p>
            The app shows ads through Google AdMob; Hala+ subscribers see no ads. We use your advertising identifier
            for personalized ads only with your consent through the iOS &quot;Allow Tracking&quot; prompt, and you can
            change this at any time in your device settings.
          </p>
          <p>
            <strong>Website (chathala.com):</strong> ads may be shown through Google AdSense on public pages and
            articles only — never inside your chats or on your account pages. Google and its partners use cookies to
            serve ads based on your visits to this and other websites. You can turn off personalized advertising at{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:underline">adssettings.google.com</a>,
            and learn how Google uses this data at{" "}
            <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:underline">policies.google.com/technologies/partner-sites</a>.
            Visitors in the European Economic Area, the United Kingdom and Switzerland are asked for consent before
            advertising cookies are used.
          </p>
        </PolicySection>

        <PolicySection ltr title="10. Data Security">
          <p>
            We take appropriate security measures to protect your information, including encrypting the connection
            between the app and our servers (SSL/TLS) and restricting archived media to our moderation team only.
            However, no transmission over the internet can be guaranteed 100% secure.
          </p>
        </PolicySection>

        <PolicySection ltr title="11. Data Retention">
          <ul>
            <li><strong>Your account data:</strong> for as long as your account exists.</li>
            <li>
              <strong>Hiding your account:</strong> your data stays stored and no one can see it until you sign in
              again, which restores your account as it was. You can delete it permanently at any time.
            </li>
            <li><strong>Disappearing media and stories after they end:</strong> 30 days, as described above.</li>
            <li><strong>Your story archive (if on) and highlights:</strong> until you delete them or delete your account.</li>
            <li><strong>Match results and chat:</strong> kept with the match record, to keep competitions fair and review reports.</li>
            <li>
              <strong>When you delete your account:</strong> your profile data is deleted immediately and your
              messages are disassociated from your identity. We keep security and anti-fraud records (such as the
              device identifier of violating accounts, and reports) for up to 90 days, financial records as required
              by law, and backups are erased within 30 days.
            </li>
            <li>
              <strong>If your account has an active restriction when you delete it</strong> (such as a block on
              changing your name or photo, a messaging restriction, or a suspension): we keep a one-way hashed copy
              of the account and device identifiers together with those restrictions and their end dates, for no
              more than 90 days. If you create a new account during that time, the remaining restrictions apply to
              it. Nothing of this is kept for accounts without restrictions.
            </li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="12. Your Rights">
          <ul>
            <li>Access your personal data and request a copy of it</li>
            <li>Edit or correct your data in the app or by contacting us</li>
            <li>Control your visibility in privacy settings</li>
            <li>Revoke device permissions or tracking consent at any time</li>
            <li>
              Delete your account and data at any time: in the app under{" "}
              <strong>My Profile → Settings → Delete Account</strong>, or by contacting us
            </li>
          </ul>
        </PolicySection>

        <PolicySection ltr title="13. Children's Privacy">
          <p>
            Hala is not intended for anyone under <strong>18</strong>. We do not knowingly collect information from
            minors. If we learn that someone under 18 has provided us with information, we delete it and close the
            account immediately.
          </p>
        </PolicySection>

        <PolicySection ltr title="14. Changes to This Policy">
          <p>We may update this policy from time to time and will notify you of material changes in the app.</p>
        </PolicySection>

        <PolicySection ltr title="15. Contact Us">
          <p>
            For any question about this policy or to exercise your rights, email{" "}
            <a href="mailto:kaebs19@gmail.com" className="text-accent-pink hover:underline">
              kaebs19@gmail.com
            </a>{" "}
            or use our{" "}
            <Link href="/contact" className="text-accent-pink hover:underline">
              contact page
            </Link>
            .
          </p>
        </PolicySection>
      </div>
    </div>
  );
}
