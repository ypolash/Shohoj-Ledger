import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const app = searchParams.get('app') || 'staff';

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const rawHost = request.headers.get('host') || 'localhost:3000';
  const host = forwardedHost || rawHost;
  const protocol = forwardedProto || (host.includes('localhost') || host.includes('10.0.2.2') || host.includes('127.0.0.1') ? 'http' : 'https');
  const baseUrl = `${protocol}://${host}`;

  const channel = searchParams.get('channel')?.toLowerCase();
  const isPreview = searchParams.get('preview') === 'true' || 
                    channel === 'preview' || 
                    channel === 'internal' || 
                    channel === 'beta' || 
                    channel === 'private';

  if (app === 'staff') {
    // Private / Internal Preview Channel
    if (isPreview) {
      return NextResponse.json({
        appName: 'Shohoj Staff (Preview)',
        appId: 'com.shohoj.staff',
        versionCode: 45,
        versionName: '1.8.0',
        channel: 'preview',
        minVersion: '1.0.0',
        title: 'Shohoj Staff v1.8.0 — Smart Check-In/Out Window & Improvements',
        releaseNotes: [
          '🕒 Shift-Aware Check-In & Check-Out: Check-in opens 1 hour before office hours start, and check-out opens 1 hour before office close',
          '💬 Redesigned Team Chat UI: Modern gradient bubbles, grouped messages, date separator pills, and timestamps',
          '✨ Upgraded Pill Composer: Inline @mention & #task quick chips with sleek attachment controls',
          '🍽️ Single-Click Break Dismiss: Ending break instantly dismisses countdown banner and hides prompt for the day',
          '✅ Task Checklist Fix: Resolved issue where ticking task checklist checkboxes would revert after 2 seconds'
        ],
        downloadUrl: `${baseUrl}/downloads/shohoj-staff-v1.8.0.apk?v=45`,
        fileSize: '12.8 MB',
        isForceUpdate: false,
        publishedAt: new Date().toISOString()
      });
    }

    // Default Public Production Version (Shohoj Staff v1.8.0)
    return NextResponse.json({
      appName: 'Shohoj Staff',
      appId: 'com.shohoj.staff',
      versionCode: 45,
      versionName: '1.8.0',
      minVersion: '1.0.0',
      title: 'Shohoj Staff v1.8.0 Available',
      releaseNotes: [
        '🕒 Shift-Aware Check-In & Check-Out: Check-in opens 1 hour before office hours start, and check-out opens 1 hour before office close',
        '💬 Redesigned Team Chat UI: Modern gradient bubbles, grouped messages, date separator pills, and timestamps',
        '✨ Upgraded Pill Composer: Inline @mention & #task quick chips with sleek attachment controls',
        '🍽️ Single-Click Break Dismiss: Ending break instantly dismisses countdown banner and hides prompt for the day',
        '✅ Task Checklist Fix: Resolved issue where ticking task checklist checkboxes would revert after 2 seconds'
      ],
      downloadUrl: `${baseUrl}/downloads/shohoj-staff-v1.8.0.apk?v=45`,
      fileSize: '12.8 MB',
      isForceUpdate: false,
      publishedAt: new Date().toISOString()
    });
  }

  // Fallback for general or other apps
  return NextResponse.json({
    appName: 'Shohoj Mobile',
    versionCode: 18,
    versionName: '1.6.6',
    title: 'Shohoj Mobile Update Available',
    releaseNotes: ['Custom duty sync, duty roster notifications, pause & resume lunch timer improvements'],
    downloadUrl: `${baseUrl}/downloads/shohoj-app-v1.6.6.apk`,
    isForceUpdate: false
  });
}
