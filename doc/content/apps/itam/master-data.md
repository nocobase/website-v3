---
title: Reference data
description: "Maintain categories, models, software products, manufacturers, vendors, locations, departments and people in NocoITAM. They decide what an asset is, where it is kept and whom it belongs to."
---

Reference data is the foundation of the register: every device, stock record and entitlement refers to it. The **Reference data** menu has the following pages, and **Overview** shows in one diagram how they relate.

| Page | What it records |
| --- | --- |
| **Categories** | The kinds of asset and their rules, as a tree grouped by asset type, such as "Computers › Laptops" |
| **Models** | The specific models of devices, accessories, consumables and components, such as "Dell Latitude 5440" |
| **Software products** | The software that entitlements are for, such as "Figma Professional" |
| **Manufacturers** | The makers of models and software products, with their websites and how to get support |
| **Vendors** | The parties you buy from, or who repair, lease or recycle for you; a vendor can have several types |
| **Locations** | A tree of companies, campuses, buildings, floors, rooms, racks and warehouses |
| **Departments** | The department tree, with managers, positions and onboarding kits |
| **People** | Employees and the assets in their name; see [People, joiners and leavers](people.md) |

**Categories.** A top-level category chooses an asset type: device, accessory, consumable, component or entitlement, and its subcategories follow it. The rules and defaults on a category apply to the assets under it:

- **Rules**: whether a serial number is required, and whether the asset can be assigned to a person. Devices that require a serial number must each have one when received.
- **Defaults**: the depreciation method (no depreciation, or straight line with a useful life and residual rate), the warranty months, the replacement cycle and the audit cycle. A device's planned replacement date is its purchase date plus the replacement cycle, and its book value is calculated monthly by the depreciation method.
- **Extended fields**: information to record beyond the standard fields, such as a laptop's memory and screen size. A field can be text, a number, a date, a single choice or yes / no. A field that records already have values for can only be hidden, not deleted.

When you create a category, write its name and purpose, such as "Projectors, for meeting rooms", and AI fills in the parent category, rules, defaults and extended fields; for an existing category, select **Refine**.

**Models and software products.** A model belongs to a category and records the manufacturer, model code, specification, warranty months, and end-of-life and end-of-support dates, and you can upload a picture. When the category defines extended fields, the values filled in on a model are the defaults for new devices. When you create a model or software product, write the vendor and name, and AI fills in the rest; if a model service that can search the web is connected, it looks things up online and lists its sources, and you check before saving. For an existing record, select **Refine** to check and complete it. When AI organises a record whose name is the same as or close to an existing one, it warns you, so you do not create duplicates. A model's page lists its devices or stock, and a software product's page lists its entitlements.

**Manufacturers and vendors.** For a manufacturer, you only need to write the name; AI fills in the website and support details from the web. A vendor's types are Equipment vendor, Software reseller, Service provider, Repair provider, Lessor, Recycler and Other; a vendor's page lists the purchase orders, repairs and disposals that involve it.

**Locations and departments.** Both are trees: the tree is on the left, the selected node's details are on the right, and you drag to change the hierarchy. A location's page lists the devices and stock kept there and the people who work there; a department's page lists its people, the devices it owns and its sub-departments. A department's **Onboarding kits** tab sets the department default kit and the kit for each position; see [Onboarding kits and preparing joiners](people.md#onboarding-kits-and-preparing-joiners).

A new system already has a starting set of categories, locations, departments and onboarding kits for each department, written in its default language, which you can build on. Existing data can be imported from CSV; see [Import and export](import-and-export.md).
