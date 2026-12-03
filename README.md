<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ yarn install
```

## Database seed

The seed creates or reuses a person, professional profile, active `GESTOR`
account, and link to an active `SECRETARIA` tenant. Set these environment
variables, then run `yarn db:seed`:

- `DATABASE_URL`
- `SEED_GESTOR_NOME`
- `SEED_GESTOR_CPF`
- `SEED_GESTOR_SENHA` (at least 12 characters)

Optionally set `SEED_GESTOR_MATRICULA`, `SEED_SECRETARIA_CODIGO`, and
`SEED_SECRETARIA_NOME`. The seed is safe to rerun: existing records are reused
without changing their values or resetting an existing password.
The citizen and professional logins both use CPF from the associated `Pessoa`
record; no email login is stored on either account. After seeding, sign in at
`POST /auth/profissional/login` with the seeded CPF and `SEED_GESTOR_SENHA`.

## Authentication

Configure `DATABASE_URL` and a `JWT_SECRET` containing at least 32 bytes before
starting the API. Generate a secret with `openssl rand -base64 32`.

- `POST /auth/cidadao/login` accepts `{ "cpf": "52998224725", "password": "..." }`.
- `POST /auth/profissional/login` accepts the same body and returns the
  professional's active links.
- `POST /auth/profissional/vinculo` accepts `{ "vinculoId": "..." }` with the
  professional's login token and returns a token scoped to that active link.

CPF may be sent with or without punctuation. Both endpoints return a 15-minute
Bearer access token, reject blocked accounts, and return the same response for
invalid credentials.

## Pessoa

- `GET /cidadaos/me` returns the authenticated citizen's profile, contact
  details, and basic identity information.
- `GET /profissionais/me` returns the authenticated professional's profile and
  current active links to tenants.
- `GET /profissionais?nome=Maria&cpf=52998224725` lists professionals with
  optional partial, case-insensitive name and exact CPF filters. A `GESTOR`
  sees unlinked profiles and active links in their selected secretariat and its
  units; an `ADMIN_UNIDADE` sees only professionals linked to their selected
  unit. Unlinked profiles are visible to gestores across secretariats.
- `POST /profissionais` creates a professional profile, reusing an existing
  person by CPF when available.
- `POST /profissionais/:profissionalId/vinculos` creates a separate professional
  link. `ADMIN_UNIDADE` is restricted to the selected unit; `GESTOR` may target
  any active tenant with a compatible role.
- `GET /pessoas/me` returns only the identity associated with the authenticated
  citizen session.
- `GET /pessoas/cpf/:cpf` looks up minimal identity data for a professional
  with an active `ADMIN_UNIDADE` or `ATENDENTE` link in a unit.
- `POST /pessoas/cidadaos` creates or reuses a person by exact CPF and ensures
  a `Cidadao` profile exists; it never creates a citizen login or password.

## Unidades

- `GET /unidades` lists the units under the selected secretariat for a `GESTOR`,
  or only the selected unit for an `ADMIN_UNIDADE`.
- `GET /unidades/:unidadeId` returns a unit within the caller's active scope.
- `POST /unidades` creates a unit under the selected active secretariat. The
  parent is taken from the gestor's selected link, not from the request body.
- `PATCH /unidades/:unidadeId` updates a unit's code, name, address, or phone.
- `PATCH /unidades/:unidadeId/status` activates or inactivates a unit.

Only a `GESTOR` selected in a `SECRETARIA` can create, edit, or change unit
status. An `ADMIN_UNIDADE` can only list and view the unit selected in their
active link.

Professional operations with cargo restrictions require a selected, active
link. The server rechecks the account, link, tenant, and role on each request;
`GET /profissionais/me` only requires a professional session. Identity matches
use CPF only; name and date of birth never merge records. Link selections are
stored append-only in `EventoSelecaoVinculo`, which must be included in the
database migration before deploying this flow.

The `@Roles(...)` decorator declares the allowed roles for each protected
controller route. Professional creation and link management require an active
`GESTOR` or `ADMIN_UNIDADE` scope; profile lookup is available to any
professional session.

## Compile and run the project

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
