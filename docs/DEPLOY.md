# Put TranspoLink online

The database runs on [Neon](https://neon.com). The API and the website run on [Vercel](https://vercel.com) as two projects
made from this one repository. Both have free plans; Vercel's is for personal, non-commercial projects.

> [!IMPORTANT]
> Never put the database address or `JWT_SECRET` in a file that you commit, a screenshot or a chat.

## Before you start

Anyone can open the site once it is online. Check that you are happy to show:

- the phone numbers and address in `frontend/src/components/Footer.js`, `frontend/src/pages/Contact.js` and
  `frontend/src/context/UserContext.js`
- where the contact form sends messages: the EmailJS account used in `frontend/src/pages/Contact.js`

Members' phone numbers and emails in listings are only shown to people who are signed in.

## 1. Create the database

1. Sign in to Neon and create a project. Choose the region **AWS Asia Pacific (Singapore)**. It cannot be changed later.
2. Open **Connect** and copy two connection strings:
   - **Pooled**, with `-pooler` in the address. The API uses this one.
   - **Direct**, with connection pooling switched off. It is only for creating and updating tables.

## 2. Create the tables

On your computer, in the `backend` folder with its virtual environment active (see
[Run locally](../README.md#-run-locally)), use the **direct** string. In PowerShell:

```powershell
$env:DATABASE_URL = "paste the direct connection string here"
alembic upgrade head
Remove-Item Env:DATABASE_URL
```

On macOS or Linux: `DATABASE_URL="..." alembic upgrade head`.

The last command in PowerShell matters: without it, your local server would use the online database.

## 3. Put the API online

1. In Vercel, choose **Add New → Project** and import this repository.
2. Name it, for example, `transpolink-api`, and set **Root Directory** to `backend`.
3. Add these environment variables for **Production** only, so that test versions cannot change real data:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | The **pooled** connection string |
   | `JWT_SECRET` | A new secret. Create one with `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
   | `FRONTEND_ORIGINS` | `http://localhost:3000` for now. You change it in step 5 |

4. Deploy, then copy the short address under **Domains**, such as `https://transpolink-api.vercel.app`. The longer addresses
   of single deployments ask visitors to sign in to Vercel, so do not use those.
5. Open that address followed by `/api/health`. It should say `TranspoLink API is running`.

## 4. Put the website online

1. Import the same repository again as a second project, for example `transpolink`.
2. Set **Root Directory** to `frontend`.
3. Add the environment variable `REACT_APP_API_URL` with the API address followed by `/api`, for example
   `https://transpolink-api.vercel.app/api`.
4. Deploy, then copy the address under **Domains**.

## 5. Connect them

1. In the API project, open **Settings → Environment Variables** and set `FRONTEND_ORIGINS` to the website's address, such as
   `https://transpolink.vercel.app`. Separate several addresses with commas.
2. Open **Deployments** and redeploy the latest one. Changed variables only work after a new deployment.

## 6. Check it

Register one truck driver and one business, using two browsers. Post a truck, send a booking request and accept it. Then open a
page such as `/profile` and reload it.

## Updating later

Pushing to `main` updates both projects. If a change adds a file to `backend/migrations/versions`, do step 2 again **before**
you push.

## If something does not work

| Problem | Solution |
|---|---|
| Website opens, but nothing loads or you cannot sign in | `REACT_APP_API_URL` must end in `/api`, and `FRONTEND_ORIGINS` must be exactly the website's address. Redeploy after changing them |
| `/api/health` shows a server error | A variable is missing, or `JWT_SECRET` has fewer than 32 characters. See **Logs** in the API project |
| `/api/health` says the service is temporarily unavailable | Check the pooled connection string, and whether Neon's monthly limit is used up |
| Health works, but listings show an error | The tables are missing. Do step 2 |
| The first page is a little slow | Neon's free database sleeps after 5 minutes without visitors and wakes up by itself |

The limit on wrong passwords is counted separately by each running copy of the API, so it is less strict on Vercel than on
one server. Use a shared store for it before the site has many users.
