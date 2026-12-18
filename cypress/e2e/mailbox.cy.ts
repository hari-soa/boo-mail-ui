const email = "owner@boomail.test";

const message = {
  id: "11111111-1111-4111-8111-111111111111",
  folder: "inbox",
  from: "Friend <friend@example.com>",
  to: [email],
  cc: [],
  subject: "Under the stars",
  body: "Hello from the night",
  isRead: false,
  isStarred: false,
  labelIds: [],
  date: "2026-12-13T04:00:00.000Z",
};

const stubMailbox = () => {
  cy.intercept("GET", "/api/messages?*", { items: [message], total: 1, page: 1, pageSize: 50 });
  cy.intercept("GET", "/api/messages/counts", { inbox: 1, starred: 0, sent: 0, drafts: 0, archive: 0, spam: 0, trash: 0, all: 1 });
  cy.intercept("GET", "/api/labels", []);
  cy.intercept("GET", "/api/push", { publicKey: null });
  cy.intercept("PATCH", "/api/messages/*", { ...message, isRead: true }).as("patch");
};

describe("BooMail", () => {
  it("signs in, reads a message and sends a reply", () => {
    stubMailbox();
    cy.intercept("GET", "/api/auth/session", { authenticated: false, totpRequired: true });
    cy.intercept("POST", "/api/auth/login", (request) => {
      request.reply(
        request.body.code
          ? { authenticated: true, totpRequired: true, email, csrfToken: "token" }
          : { authenticated: false, totpRequired: true, codeRequired: true },
      );
    }).as("login");
    cy.intercept("POST", "/api/messages", { statusCode: 201, body: { ...message, folder: "sent" } }).as("send");

    cy.visit("/");
    cy.get('[aria-label="Email"]').type(email);
    cy.get('[aria-label="Password"]').type("a-very-long-test-password");
    cy.contains("button", "Sign in").click();
    cy.wait("@login").its("request.body.code").should("be.undefined");
    cy.get('[aria-label="Verification code"]').type("123456");
    cy.contains("button", "Verify").click();
    cy.wait("@login").its("request.body.code").should("eq", "123456");

    cy.contains("Under the stars").click();
    cy.contains("Hello from the night");
    cy.contains("button", "Reply").click();
    cy.get('[aria-label="To"]').should("have.value", "friend@example.com");
    cy.contains("button", "Send").click();
    cy.wait("@send").its("request.headers").should("have.property", "x-csrf-token", "token");
    cy.contains("Message sent");
  });

  it("can be installed from the browser", () => {
    cy.intercept("GET", "/api/auth/session", { authenticated: false, totpRequired: false });
    cy.visit("/");
    cy.get('link[rel="manifest"]').should("have.attr", "href", "/manifest.webmanifest");
    cy.request("/manifest.webmanifest").then((response) => {
      const manifest = typeof response.body === "string" ? JSON.parse(response.body) : response.body;
      expect(manifest.display).to.eq("standalone");
      manifest.icons.forEach((icon: { src: string }) => {
        cy.request(icon.src).its("headers.content-type").should("include", "image/png");
      });
    });
  });

  it("has no install button and serves the notification worker", () => {
    stubMailbox();
    cy.intercept("GET", "/api/auth/session", { authenticated: true, totpRequired: false, email, csrfToken: "token" });
    cy.visit("/");
    cy.contains("nav button", "Sign out").should("be.visible");
    cy.get('[aria-label="Notifications"]').should("not.exist");
    cy.contains("button", /install/i).should("not.exist");
    cy.request("/sw.js").its("body").should("include", "showNotification");
  });

  it("labels several messages at once", () => {
    stubMailbox();
    cy.intercept("GET", "/api/labels", [
      { id: "22222222-2222-4222-8222-222222222222", name: "Work", color: "army", parentId: null, visible: true, unread: 1, system: false, rules: [] },
    ]);
    cy.intercept("GET", "/api/auth/session", { authenticated: true, totpRequired: false, email, csrfToken: "token" });
    cy.visit("/");
    cy.get('[aria-label="Select all"]').check();
    cy.contains("button", "Label as").click();
    cy.contains("label", "Work").find("input").click();
    cy.wait("@patch").its("request.body.labelIds").should("deep.equal", ["22222222-2222-4222-8222-222222222222"]);
  });

  it("returns to the login screen when the session expires", () => {
    stubMailbox();
    let authenticated = true;
    cy.intercept("GET", "/api/auth/session", (request) => {
      request.reply({ authenticated, totpRequired: false, email, csrfToken: "token" });
    });
    cy.visit("/");
    cy.contains("Under the stars").then(() => {
      authenticated = false;
      cy.intercept("POST", "/api/sync", { statusCode: 401, body: { error: "Authentication required" } });
    });
    cy.get('[aria-label="Refresh"]').click();
    cy.contains("button", "Sign in");
  });
});
