# Estoke

## Vendas

Acesse **Vendas** no menu após autenticar. É possível criar e editar rascunhos, consultar vendas, finalizar com pagamento parcial e cancelar. A finalização baixa o estoque; o cancelamento de venda finalizada o repõe. Pagamentos registrados são preservados e não são estornados automaticamente.

O módulo depende dos endpoints de vendas da API `estoke-api` descritos no README do backend. A pesquisa de clientes usa nome e CPF; o cadastro atual não possui CNPJ.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

### Access from the local network

To access the development server from another machine, start it with:

```bash
npm start -- --host 0.0.0.0
```

Open `http://192.168.0.20:4200/` from the other machine. If the server's IP changes, update both `allowedHosts` lists in `angular.json` and restart the server. Allow port 4200 through the server's firewall if necessary. Only expose the development server on a trusted network.

The frontend currently connects to the API at `http://localhost:8080`, which refers to the machine running the browser. Accessing the frontend from another machine therefore also requires an API reachable from that machine and a suitable frontend API URL and backend CORS configuration.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
