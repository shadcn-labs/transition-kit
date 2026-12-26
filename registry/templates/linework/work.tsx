"use client";

import { Cards } from "@/registry/templates/linework/card";
import { PROJECTS } from "@/registry/templates/linework/data";
import {
  Footer,
  Header,
  Row,
  Title,
} from "@/registry/templates/linework/layout";

export const LineWork = () => (
  <>
    <Header current="work" />
    <main>
      <Title as="h1" title="Work">
        Six projects from the last three years.
      </Title>
      <Row>
        <Cards projects={PROJECTS} />
      </Row>
    </main>
    <Footer />
  </>
);
