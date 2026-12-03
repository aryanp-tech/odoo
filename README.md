<div align="center">

# Odoo Next

### Enterprise Frontend Modernization

**Redesigning the Experience. Preserving the Infrastructure.**

<br/>

<img width="100%" alt="Odoo Next Transformation" src="https://quickchart.io/graphviz?format=png&graph=digraph%7Bgraph%5Bbgcolor%3D%22%230F172A%22%2Cpad%3D%220.4%22%2Crankdir%3DLR%5D%3Bnode%5Bshape%3Dbox%2Cstyle%3D%22rounded%2Cfilled%22%2Cfontname%3D%22Arial%22%2Cfontcolor%3Dwhite%2Ccolor%3D%22%236366F1%22%2Cfillcolor%3D%22%23312E81%22%2Cfontsize%3D18%2Cmargin%3D%220.22%2C0.16%22%5D%3Bedge%5Bcolor%3D%22%23818CF8%22%2Cpenwidth%3D2%5D%3Ba%5Blabel%3D%22ODOO%20ERP%5CnExisting%20foundation%22%2Cfillcolor%3D%22%23714B67%22%5D%3Bb%5Blabel%3D%22ODOO%20NEXT%5CnEnterprise%20UI%20modernization%22%2Cfontsize%3D24%2Cfillcolor%3D%22%234338CA%22%5D%3Bc%5Blabel%3D%22Modern%20workspaces%5CnAdmin%20%2B%20Employee%22%2Cfillcolor%3D%22%230E7490%22%5D%3Ba-%3Eb-%3Ec%3B%7D"/>

<br/><br/>

![Frontend](https://img.shields.io/badge/FRONTEND-CUSTOM_ENGINEERING-6366F1?style=for-the-badge)
![Odoo](https://img.shields.io/badge/ODOO-ERP-714B67?style=for-the-badge&logo=odoo&logoColor=white)
![UI](https://img.shields.io/badge/UI%2FUX-MODERN_ENTERPRISE-2563EB?style=for-the-badge)
![Backend](https://img.shields.io/badge/BACKEND-UNCHANGED-059669?style=for-the-badge)

<br/>

[Overview](#overview) •
[Workspaces](#application-workspaces) •
[Roles](#role-based-access) •
[Permissions](#permission-mapping) •
[Architecture](#system-architecture) •
[Data Flow](#application-data-flow)

<br/>

![Stars](https://img.shields.io/github/stars/aryanp-tech/odoo?style=flat-square&color=6366F1)
![Forks](https://img.shields.io/github/forks/aryanp-tech/odoo?style=flat-square&color=6366F1)
![Last Commit](https://img.shields.io/github/last-commit/aryanp-tech/odoo/dev?style=flat-square&color=059669)

</div>

---

## Overview

**Odoo Next** is a frontend engineering initiative that transforms
the conventional Odoo ERP interface into a modern enterprise workspace.

The project focuses on redesigned dashboards, role-oriented navigation,
consistent components and intuitive business interfaces while retaining
the original Odoo backend, authentication, permissions and database.

<div align="center">

<table>
<tr>
<td align="center" width="25%">
<h1>UI/UX</h1>
<strong>Frontend Redesign</strong>
<br/><sub>Modern Enterprise Interface</sub>
</td>
<td align="center" width="25%">
<h1>02</h1>
<strong>Core Workspaces</strong>
<br/><sub>Admin & Employee</sub>
</td>
<td align="center" width="25%">
<h1>10</h1>
<strong>Documented Groups</strong>
<br/><sub>Existing Custom Roles</sub>
</td>
<td align="center" width="25%">
<h1>00</h1>
<strong>Backend Changes</strong>
<br/><sub>Original ERP Retained</sub>
</td>
</tr>
</table>

</div>

---

## What We Built

<table>
<tr>
<td align="center" width="33%">

<img src="https://img.shields.io/badge/01-REDESIGN-6366F1?style=for-the-badge"/>

<h3>Modern Interface</h3>

Redesigned dashboards, layouts, forms and business interfaces.

</td>
<td align="center" width="33%">

<img src="https://img.shields.io/badge/02-REORGANIZE-0891B2?style=for-the-badge"/>

<h3>Unified Experience</h3>

Structured navigation and role-oriented application workspaces.

</td>
<td align="center" width="33%">

<img src="https://img.shields.io/badge/03-PRESERVE-059669?style=for-the-badge"/>

<h3>ERP Compatibility</h3>

Original business logic, authentication and database retained.

</td>
</tr>
</table>

---

## Application Workspaces

<div align="center">

<img width="100%" alt="Administrative and Employee Workspace Map" src="https://quickchart.io/graphviz?format=png&graph=digraph%7Brankdir%3DTB%3Bgraph%5Bbgcolor%3D%22%23F8FAFC%22%2Cpad%3D%220.28%22%2Cranksep%3D%220.45%22%2Cnodesep%3D%220.28%22%5D%3Bnode%5Bshape%3Dbox%2Cstyle%3D%22rounded%2Cfilled%22%2Cfontname%3D%22Arial%22%2Cfontsize%3D13%2Ccolor%3D%22%23CBD5E1%22%2Cfillcolor%3D%22%23E0E7FF%22%2Cfontcolor%3D%22%230F172A%22%2Cmargin%3D%220.16%2C0.11%22%5D%3Bedge%5Bcolor%3D%22%2364748B%22%2Carrowsize%3D0.7%5D%3Ba%5Blabel%3D%22Odoo%20Next%22%2Cfillcolor%3D%22%234338CA%22%2Cfontcolor%3Dwhite%5D%3Bb%5Blabel%3D%22Admin%20workspace%22%2Cfillcolor%3D%22%23DBEAFE%22%5D%3Bc%5Blabel%3D%22Employee%20workspace%22%2Cfillcolor%3D%22%23D1FAE5%22%5D%3Ba-%3Eb%3Ba-%3Ec%3Bb-%3Ed%3Bb-%3Ee%3Bb-%3Ef%3Bc-%3Eg%3Bc-%3Eh%3Bc-%3Ei%3Bd%5Blabel%3D%22Employees%22%5D%3Be%5Blabel%3D%22Attendance%20%2F%20leave%22%5D%3Bf%5Blabel%3D%22Projects%22%5D%3Bg%5Blabel%3D%22Personal%20dashboard%22%5D%3Bh%5Blabel%3D%22Check-in%20%2F%20leave%22%5D%3Bi%5Blabel%3D%22Tasks%20%2F%20timesheets%22%5D%3B%7D"/>

<br/>

<sub>Illustration of the redesigned workspace structure.</sub>

</div>

<table>
<tr>
<td width="50%" valign="top">

<h3>Super Admin Workspace</h3>

<img src="https://img.shields.io/badge/WORKSPACE-ADMINISTRATION-7C3AED?style=for-the-badge"/>

<ul>
<li>Organization overview</li>
<li>Employee management</li>
<li>Attendance visualization</li>
<li>Leave administration</li>
<li>Project overview</li>
<li>Administrative navigation</li>
</ul>

</td>
<td width="50%" valign="top">

<h3>Employee Workspace</h3>

<img src="https://img.shields.io/badge/WORKSPACE-SELF_SERVICE-0891B2?style=for-the-badge"/>

<ul>
<li>Personalized dashboard</li>
<li>Check-in and check-out</li>
<li>Leave balances</li>
<li>Assigned projects</li>
<li>Tasks and timesheets</li>
<li>Personal profile</li>
</ul>

</td>
</tr>
</table>

---

## Application Ecosystem

<div align="center">

<table>
<tr>
<td align="center" width="25%">
<img src="https://img.shields.io/badge/01-DASHBOARD-6366F1?style=for-the-badge"/>
<br/><sub>Business Overview</sub>
</td>
<td align="center" width="25%">
<img src="https://img.shields.io/badge/02-EMPLOYEES-2563EB?style=for-the-badge"/>
<br/><sub>Workforce</sub>
</td>
<td align="center" width="25%">
<img src="https://img.shields.io/badge/03-ATTENDANCE-0891B2?style=for-the-badge"/>
<br/><sub>Daily Operations</sub>
</td>
<td align="center" width="25%">
<img src="https://img.shields.io/badge/04-LEAVES-059669?style=for-the-badge"/>
<br/><sub>Requests</sub>
</td>
</tr>
<tr>
<td align="center">
<img src="https://img.shields.io/badge/05-PROJECTS-7C3AED?style=for-the-badge"/>
<br/><sub>Project Workspace</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/06-TASKS-6366F1?style=for-the-badge"/>
<br/><sub>Assignments</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/07-TIMESHEETS-0EA5E9?style=for-the-badge"/>
<br/><sub>Work Hours</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/08-PERFORMANCE-D97706?style=for-the-badge"/>
<br/><sub>Employee Reviews</sub>
</td>
</tr>
<tr>
<td align="center">
<img src="https://img.shields.io/badge/09-IT_ASSETS-475569?style=for-the-badge"/>
<br/><sub>Equipment</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/10-HELPDESK-2563EB?style=for-the-badge"/>
<br/><sub>Support</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/11-VOTING-059669?style=for-the-badge"/>
<br/><sub>Engagement</sub>
</td>
<td align="center">
<img src="https://img.shields.io/badge/12-ADMINISTRATION-714B67?style=for-the-badge"/>
<br/><sub>Configuration</sub>
</td>
</tr>
</table>

<sub>Business interface scope; availability depends on configured Odoo modules.</sub>

</div>

---

## Role-Based Access

The frontend is designed around the existing organizational access
groups and permissions managed by Odoo.

<div align="center">

<img width="100%" alt="Distribution of 10 documented custom access groups" src="https://quickchart.io/chart?version=4&amp;format=png&amp;width=780&amp;height=320&amp;backgroundColor=%23F8FAFC&amp;c=%7B%22type%22%3A%22doughnut%22%2C%22data%22%3A%7B%22labels%22%3A%5B%22Admin%20%2F%20Performance%22%2C%22IT%20Operations%22%2C%22Team%20Lead%20%2F%20BDE%22%2C%22Voting%22%2C%22Server%20Issues%22%5D%2C%22datasets%22%3A%5B%7B%22data%22%3A%5B2%2C2%2C2%2C2%2C2%5D%2C%22backgroundColor%22%3A%5B%22%236366F1%22%2C%22%230891B2%22%2C%22%23059669%22%2C%22%23D97706%22%2C%22%23A855F7%22%5D%2C%22borderColor%22%3A%22%23F8FAFC%22%2C%22borderWidth%22%3A3%7D%5D%7D%2C%22options%22%3A%7B%22plugins%22%3A%7B%22legend%22%3A%7B%22position%22%3A%22right%22%2C%22labels%22%3A%7B%22color%22%3A%22%230F172A%22%2C%22font%22%3A%7B%22size%22%3A14%7D%7D%7D%2C%22title%22%3A%7B%22display%22%3Atrue%2C%22text%22%3A%2210%20documented%20custom%20access%20groups%22%2C%22color%22%3A%22%230F172A%22%2C%22font%22%3A%7B%22size%22%3A20%7D%7D%7D%2C%22cutout%22%3A%2262%25%22%7D%7D"/>

<br/>

<sub>Distribution of documented access groups, not active employee counts.</sub>

</div>

### Custom Access Groups

| Domain | Access Groups |
| :--- | :--- |
| Administration | Super Admin |
| Performance | Quarterly Review Super Admin |
| IT Operations | IT Officer, IT Admin |
| Team Operations | TL stage, BDE Tage |
| Employee Engagement | Employee Voting User, Employee Voting Admin |
| Infrastructure | Server Issue User, Server Issue Admin |

---

## Permission Mapping

<div align="center">

<img width="100%" alt="Role-specific permission graph" src="https://quickchart.io/graphviz?format=png&graph=digraph%7Brankdir%3DLR%3Bgraph%5Bbgcolor%3D%22%23F8FAFC%22%2Cpad%3D%220.28%22%2Cranksep%3D%220.45%22%2Cnodesep%3D%220.28%22%5D%3Bnode%5Bshape%3Dbox%2Cstyle%3D%22rounded%2Cfilled%22%2Cfontname%3D%22Arial%22%2Cfontsize%3D13%2Ccolor%3D%22%23CBD5E1%22%2Cfillcolor%3D%22%23E0E7FF%22%2Cfontcolor%3D%22%230F172A%22%2Cmargin%3D%220.16%2C0.11%22%5D%3Bedge%5Bcolor%3D%22%2364748B%22%2Carrowsize%3D0.7%5D%3Ba%5Blabel%3D%22IT%20Officer%22%5D%3Bb%5Blabel%3D%22IT%20Admin%22%5D%3Bc%5Blabel%3D%22Voting%20User%22%5D%3Bd%5Blabel%3D%22Voting%20Admin%22%5D%3Be%5Blabel%3D%22Server%20Issue%20User%22%5D%3Bf%5Blabel%3D%22Server%20Issue%20Admin%22%5D%3Bg%5Blabel%3D%22TL%20stage%22%5D%3Bh%5Blabel%3D%22Quarterly%20Review%20Super%20Admin%22%5D%3Bnode%5Bfillcolor%3D%22%23D1FAE5%22%5D%3Bi%5Blabel%3D%22Employee%20visibility%20%2F%20IT%20menus%22%5D%3Bj%5Blabel%3D%22Equipment%20details%20%2F%20ticket%20reassignment%22%5D%3Bk%5Blabel%3D%22Own%20voting%20records%22%5D%3Bl%5Blabel%3D%22All%20votes%20%2F%20delete%22%5D%3Bm%5Blabel%3D%22Own%20issues%22%5D%3Bn%5Blabel%3D%22All%20issues%20%2F%20reassign%22%5D%3Bo%5Blabel%3D%22Weekly%20review%20%2F%20employee%20visibility%22%5D%3Bp%5Blabel%3D%22Completed%20reviews%20%2F%20salary%20details%20%2F%20export%22%5D%3Ba-%3Ei%3Bb-%3Ej%3Bc-%3Ek%3Bd-%3El%3Be-%3Em%3Bf-%3En%3Bg-%3Eo%3Bh-%3Ep%3B%7D"/>

</div>

### Role-Specific Access Matrix

| Role | Record Access | Special Permissions |
| :--- | :--- | :--- |
| Super Admin | Configuration-dependent | Administrative access |
| Quarterly Review Super Admin | Completed reviews | Salary details, PMS export |
| IT Officer | Employee visibility | IT menus |
| IT Admin | Equipment details | Ticket reassignment |
| TL stage | Employee visibility | Weekly reviews |
| BDE Tage | Configuration-dependent | Business development |
| Employee Voting User | Own records | Voting access |
| Employee Voting Admin | All voting records | Delete records |
| Server Issue User | Own issues | Issue access |
| Server Issue Admin | All issues | Reassignment |

<sub>Selected documented permissions. Effective permissions remain
controlled by the original Odoo backend.</sub>

---

## System Architecture

<div align="center">

<img width="100%" alt="Frontend and existing Odoo backend architecture" src="https://quickchart.io/graphviz?format=png&graph=digraph%7Brankdir%3DLR%3Bgraph%5Bbgcolor%3D%22%23F8FAFC%22%2Cpad%3D%220.28%22%2Cranksep%3D%220.45%22%2Cnodesep%3D%220.28%22%5D%3Bnode%5Bshape%3Dbox%2Cstyle%3D%22rounded%2Cfilled%22%2Cfontname%3D%22Arial%22%2Cfontsize%3D13%2Ccolor%3D%22%23CBD5E1%22%2Cfillcolor%3D%22%23E0E7FF%22%2Cfontcolor%3D%22%230F172A%22%2Cmargin%3D%220.16%2C0.11%22%5D%3Bedge%5Bcolor%3D%22%2364748B%22%2Carrowsize%3D0.7%5D%3Bu%5Blabel%3D%22Enterprise%20user%22%5D%3Bf%5Blabel%3D%22Custom%20frontend%5CnNavigation%20%7C%20Dashboard%20%7C%20Modules%22%2Cfillcolor%3D%22%234338CA%22%2Cfontcolor%3Dwhite%5D%3Bo%5Blabel%3D%22Existing%20Odoo%5CnAuthentication%20%7C%20ACL%20%7C%20Business%20logic%22%2Cfillcolor%3D%22%23714B67%22%2Cfontcolor%3Dwhite%5D%3Bd%5Blabel%3D%22PostgreSQL%22%2Cshape%3Dcylinder%2Cfillcolor%3D%22%23DBEAFE%22%5D%3Bu-%3Ef%3Bf-%3Eo%5Bdir%3Dboth%5D%3Bo-%3Ed%5Bdir%3Dboth%5D%3B%7D"/>

<br/>

**Custom Presentation Layer + Existing ERP Infrastructure**

</div>

| Layer | Responsibility | Development Scope |
| :--- | :--- | :---: |
| Frontend | Interface and interactions | `REDESIGNED` |
| Dashboard | Business data presentation | `REDESIGNED` |
| Navigation | Application organization | `REDESIGNED` |
| Odoo | Business logic and services | `UNCHANGED` |
| Authentication | Identity and access | `UNCHANGED` |
| PostgreSQL | Data persistence | `UNCHANGED` |

---

## Application Data Flow

<div align="center">

<img width="85%" alt="Application data flow and authorization" src="https://quickchart.io/graphviz?format=png&graph=digraph%7Brankdir%3DTB%3Bgraph%5Bbgcolor%3D%22%23F8FAFC%22%2Cpad%3D%220.28%22%2Cranksep%3D%220.45%22%2Cnodesep%3D%220.28%22%5D%3Bnode%5Bshape%3Dbox%2Cstyle%3D%22rounded%2Cfilled%22%2Cfontname%3D%22Arial%22%2Cfontsize%3D13%2Ccolor%3D%22%23CBD5E1%22%2Cfillcolor%3D%22%23E0E7FF%22%2Cfontcolor%3D%22%230F172A%22%2Cmargin%3D%220.16%2C0.11%22%5D%3Bedge%5Bcolor%3D%22%2364748B%22%2Carrowsize%3D0.7%2Cfontname%3D%22Arial%22%2Cfontsize%3D10%5D%3Bu%5Blabel%3D%22User%20opens%20a%20module%22%5D%3Bf%5Blabel%3D%22Frontend%20requests%20business%20records%22%2Cfillcolor%3D%22%234338CA%22%2Cfontcolor%3Dwhite%5D%3Ba%5Blabel%3D%22Odoo%20checks%20access%20rights%20and%20record%20rules%22%2Cshape%3Ddiamond%2Cfillcolor%3D%22%23FEF3C7%22%5D%3Bd%5Blabel%3D%22Odoo%20ORM%20%2F%20PostgreSQL%22%2Cshape%3Dcylinder%2Cfillcolor%3D%22%23DBEAFE%22%5D%3Br%5Blabel%3D%22Authorized%20response%22%5D%3Bv%5Blabel%3D%22Render%20dashboard%20%2F%20table%20%2F%20form%22%2Cfillcolor%3D%22%23D1FAE5%22%5D%3Bx%5Blabel%3D%22Access%20denied%22%2Cfillcolor%3D%22%23FEE2E2%22%5D%3Bu-%3Ef-%3Ea%3Ba-%3Ed%5Blabel%3D%22Allowed%22%5D%3Ba-%3Ex%5Blabel%3D%22Denied%22%5D%3Bd-%3Er-%3Ev%3B%7D"/>

<br/>

<sub>High-level interaction model illustrating the existing backend
authorization boundary.</sub>

</div>

---

## Frontend Engineering

<table>
<tr>
<td width="50%" valign="top">

<h3>01 / Component Design</h3>

![Focus](https://img.shields.io/badge/Focus-Reusability-6366F1)

Reusable presentation patterns for dashboards,
forms, tables and layouts.

</td>
<td width="50%" valign="top">

<h3>02 / Role-Based Experience</h3>

![Focus](https://img.shields.io/badge/Focus-Access_Awareness-0891B2)

Role-oriented workspaces based on existing
organizational responsibilities.

</td>
</tr>
<tr>
<td valign="top">

<h3>03 / Information Architecture</h3>

![Focus](https://img.shields.io/badge/Focus-Visual_Clarity-7C3AED)

Structured enterprise data and clear
dashboard presentation.

</td>
<td valign="top">

<h3>04 / Design Consistency</h3>

![Focus](https://img.shields.io/badge/Focus-Design_System-059669)

Consistent typography, spacing,
colors and interaction patterns.

</td>
</tr>
<tr>
<td valign="top">

<h3>05 / ERP Integration</h3>

![Focus](https://img.shields.io/badge/Focus-Compatibility-714B67)

Modern presentation of established
Odoo business functionality.

</td>
<td valign="top">

<h3>06 / Maintainability</h3>

![Focus](https://img.shields.io/badge/Focus-Separation_of_Concerns-2563EB)

Frontend modernization without
reimplementing the ERP backend.

</td>
</tr>
</table>

---

## Design System

<div align="center">

![Canvas](https://img.shields.io/badge/CANVAS-FFFFFF-FFFFFF?style=for-the-badge&labelColor=334155)
![Surface](https://img.shields.io/badge/SURFACE-F8FAFC-F8FAFC?style=for-the-badge&labelColor=334155)
![Neutral](https://img.shields.io/badge/NEUTRAL-F1F5F9-F1F5F9?style=for-the-badge&labelColor=334155)
![Border](https://img.shields.io/badge/BORDER-E2E8F0-E2E8F0?style=for-the-badge&labelColor=334155)

<br/>

![Primary](https://img.shields.io/badge/PRIMARY_TEXT-0F172A-0F172A?style=for-the-badge)
![Secondary](https://img.shields.io/badge/SECONDARY_TEXT-64748B-64748B?style=for-the-badge)

<br/>

![Success](https://img.shields.io/badge/SUCCESS-DCFCE7-DCFCE7?style=for-the-badge&labelColor=166534)
![Information](https://img.shields.io/badge/INFO-DBEAFE-DBEAFE?style=for-the-badge&labelColor=1D4ED8)
![Warning](https://img.shields.io/badge/WARNING-FEF3C7-FEF3C7?style=for-the-badge&labelColor=92400E)
![Error](https://img.shields.io/badge/ERROR-FEE2E2-FEE2E2?style=for-the-badge&labelColor=991B1B)

<br/><br/>

`LIGHT MODE` • `CLEAN SURFACES` • `SOFT ACCENTS` • `VISUAL CONSISTENCY`

<sub>Illustrative visual design direction.</sub>

</div>

---

## Before & After

| Traditional Odoo | Odoo Next |
| :--- | :--- |
| Conventional ERP interface | Modern enterprise workspace |
| Traditional dashboard layout | Structured visual dashboards |
| Complex module navigation | Unified application navigation |
| Dense information presentation | Clear visual hierarchy |
| Generic interfaces | Role-oriented experiences |
| Conventional presentation patterns | Consistent visual language |

<div align="center">

![Preserved](https://img.shields.io/badge/Original_Backend-PRESERVED-059669?style=for-the-badge)

</div>

---

## Technology Ecosystem

<div align="center">

### Presentation Layer

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Existing ERP Infrastructure

![Odoo](https://img.shields.io/badge/Odoo-714B67?style=for-the-badge&logo=odoo&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

### Development Tools

![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)

</div>

<sub>Frontend framework and dependency versions are defined in the
frontend source manifest.</sub>

---

## Project Structure

```text
odoo/
│
├── frontend/              Custom frontend modernization
│   └── dist/              Compiled frontend
│
├── odoo/                  Existing ERP framework
├── addons/                Existing business applications
├── hrms-core/             Existing HRMS functionality
├── squadfocus/            Existing business extensions
│
├── odoo-bin
├── requirements.txt
├── LICENSE
└── README.md
```

<div align="center">

[![Source](https://img.shields.io/badge/EXPLORE-FRONTEND_SOURCE-6366F1?style=for-the-badge&logo=github)](./frontend)

</div>

---

## Getting Started

<details>
<summary><strong>Clone Repository</strong></summary>

<br/>

```bash
git clone -b dev https://github.com/aryanp-tech/odoo.git

cd odoo/frontend
```

Use the frontend source branch containing the dependency manifest.

For an npm-based frontend, where configured:

```bash
npm install
npm run dev
```

Production build, where supported:

```bash
npm run build
```

Connect the application to the existing configured Odoo backend.

Default Odoo address:

```text
http://localhost:8069
```

</details>

---

## Repository Insights

<div align="center">

![Commits](https://img.shields.io/github/commit-activity/m/aryanp-tech/odoo?style=for-the-badge&label=Monthly_Commits&color=6366F1)

![Last Commit](https://img.shields.io/github/last-commit/aryanp-tech/odoo/dev?style=for-the-badge&color=059669)

<br/>

![Issues](https://img.shields.io/github/issues/aryanp-tech/odoo?style=flat-square&color=0EA5E9)
![Pull Requests](https://img.shields.io/github/issues-pr/aryanp-tech/odoo?style=flat-square&color=6366F1)
![Repository Size](https://img.shields.io/github/repo-size/aryanp-tech/odoo?style=flat-square&color=7C3AED)

<br/><br/>

[Commit History](https://github.com/aryanp-tech/odoo/commits/dev/) •
[Repository Insights](https://github.com/aryanp-tech/odoo/pulse) •
[Contributors](https://github.com/aryanp-tech/odoo/graphs/contributors)

<sub>Repository statistics include the original ERP source.</sub>

</div>

---

## Engineering Contribution

<table>
<tr>
<td align="center" width="50%">

<h2>FRONTEND</h2>

<img src="https://img.shields.io/badge/CUSTOM_DEVELOPMENT-6366F1?style=for-the-badge"/>

<br/><br/>

**Aryan Patel**

<br/>

UI Modernization

Dashboard Engineering

Interface Components

Navigation & Presentation

</td>
<td align="center" width="50%">

<h2>BACKEND</h2>

<img src="https://img.shields.io/badge/EXISTING_INFRASTRUCTURE-059669?style=for-the-badge"/>

<br/><br/>

**Odoo S.A. & Contributors**

<br/>

ERP Framework

Business Logic

Authentication & Authorization

Database Architecture

</td>
</tr>
</table>

---

## License

The original Odoo source code and business modules remain subject
to their applicable licensing and copyright terms.

[Upstream Odoo](https://github.com/odoo/odoo) •
[License](./LICENSE) •
[Copyright](./COPYRIGHT)

This project is an independent frontend customization,
not an official Odoo product.

---

<div align="center">

<a href="https://github.com/aryanp-tech">
<img src="https://github.com/aryanp-tech.png" width="100" alt="Developer profile"/>
</a>

## Aryan Patel

**Software Engineer | Full-Stack Developer**

Frontend Engineering • Enterprise Applications • System Design

<br/>

[![GitHub](https://img.shields.io/badge/GITHUB-ARYANP--TECH-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/aryanp-tech)

[![Repository](https://img.shields.io/badge/EXPLORE-ODOO_NEXT-6366F1?style=for-the-badge&logo=github&logoColor=white)](https://github.com/aryanp-tech/odoo)

<br/>

---

# ODOO NEXT

**Redefining the Interface. Preserving the Foundation.**

<sub>Designed and developed by Aryan Patel</sub>

</div>
