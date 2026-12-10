# DREAM-FITNESS-STUDIO

A React + Vite gym website with monthly membership requests, member accounts, a contact form, and a demo admin dashboard.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use `npm run build` to generate the production files in `dist/` and `npm run preview` to preview that build.

## Try the member and admin features

1. Open Membership, choose a plan, create a member account, and submit a booking request.
2. Check the request in My Membership. Submit a test message on Contact.
3. Sign out and sign in as `admin@dreamfitness.demo` with password `DreamAdmin123!`.
4. View registered members, change the booking to Confirmed, and mark the enquiry as Resolved.
5. Sign back in as the member to see the updated booking status.

The project uses browser LocalStorage for accounts, sessions, bookings, and enquiries. Complete the demo on the same browser and origin. The admin account and access checks are client-side demo features. Use sample data. Membership prices and coach offerings are sample content, and bookings are requests without payment processing.

## Source files

- `src/App.jsx` contains the pages, navigation, and user flows.
- `src/storage.js` contains the LocalStorage state hook and password hashing.
- `src/styles.css` defines the responsive black-and-red design.

Hero photo by [Luke Witter on Unsplash](https://unsplash.com/photos/a-man-holding-a-dumbbell-in-a-gym-k47w6BeapCs).
