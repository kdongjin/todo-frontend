This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## E2E 테스트

E2E 테스트는 [Playwright](https://playwright.dev/)만 사용한다.

E2E는 백엔드 기동을 전제로 한다. 다음 순서로 실행한다.

```bash
# 1. todo-backend에서 dev 프로파일로 백엔드를 먼저 기동한다
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# 2. todo-frontend에서 E2E 테스트를 실행한다 (dev 서버는 자동 기동됨)
npm run test:e2e
```

테스트 계정은 시나리오마다 랜덤 이메일로 회원가입하는 방식을 기본으로 한다. 격리가 보장되며 백엔드에 별도 시드 API를 만들 필요가 없다.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
