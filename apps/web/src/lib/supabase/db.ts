import { supabase } from './client';
import { Lead, Deal, Ticket, Company, Contact, Activity, CRMDocument } from '../../types';

export const supabaseDb = {
  // Leads
  async getLeads(orgId: string): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((d: any) => ({
      id: d.id,
      organizationId: d.organization_id,
      ownerId: d.owner_id,
      firstName: d.first_name,
      lastName: d.last_name,
      email: d.email,
      phone: d.phone,
      companyName: d.company_name,
      source: d.source,
      status: d.status,
      estimatedValue: Number(d.estimated_value) || 0,
      convertedContactId: d.converted_contact_id,
      convertedCompanyId: d.converted_company_id,
      convertedDealId: d.converted_deal_id,
      convertedAt: d.converted_at,
      convertedById: d.converted_by_id,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },

  async createLead(
    lead: Partial<Lead> & { organizationId: string; ownerId: string },
  ): Promise<Lead | null> {
    const { data, error } = await supabase
      .from('leads')
      .insert({
        organization_id: lead.organizationId,
        owner_id: lead.ownerId,
        first_name: lead.firstName || '',
        last_name: lead.lastName || '',
        email: lead.email || '',
        phone: lead.phone,
        company_name: lead.companyName || '',
        source: lead.source || 'WEBSITE',
        status: lead.status || 'NEW',
        estimated_value: lead.estimatedValue || 0,
      })
      .select()
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      organizationId: data.organization_id,
      ownerId: data.owner_id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      phone: data.phone,
      companyName: data.company_name,
      source: data.source,
      status: data.status,
      estimatedValue: Number(data.estimated_value) || 0,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  // Deals
  async getDeals(orgId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((d: any) => ({
      id: d.id,
      organizationId: d.organization_id,
      pipelineId: d.pipeline_id,
      stageId: d.stage_id,
      companyId: d.company_id,
      contactId: d.contact_id,
      ownerId: d.owner_id,
      title: d.title,
      amount: Number(d.amount) || 0,
      expectedCloseDate: d.expected_close_date,
      status: d.status,
      approvalStatus: d.approval_status,
      approvedById: d.approved_by_id,
      approvedAt: d.approved_at,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },

  // Companies
  async getCompanies(orgId: string): Promise<Company[]> {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('organization_id', orgId)
      .order('name', { ascending: true });

    if (error || !data) return [];

    return data.map((c: any) => ({
      id: c.id,
      organizationId: c.organization_id,
      ownerId: c.owner_id,
      name: c.name,
      domain: c.domain,
      industry: c.industry,
      size: c.size,
      tier: c.tier,
      annualRevenue: Number(c.annual_revenue) || 0,
      phone: c.phone,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));
  },

  // Contacts
  async getContacts(orgId: string): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('organization_id', orgId)
      .order('last_name', { ascending: true });

    if (error || !data) return [];

    return data.map((c: any) => ({
      id: c.id,
      organizationId: c.organization_id,
      companyId: c.company_id,
      ownerId: c.owner_id,
      firstName: c.first_name,
      lastName: c.last_name,
      email: c.email,
      phone: c.phone,
      title: c.title,
      department: c.department,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));
  },

  // Tickets
  async getTickets(orgId: string): Promise<Ticket[]> {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((t: any) => ({
      id: t.id,
      organizationId: t.organization_id,
      ticketNumber: t.ticket_number,
      title: t.subject || t.title || 'Support Request',
      description: t.description || '',
      requesterContactId: t.contact_id || 'contact_anon',
      companyId: t.company_id,
      assignedUserId: t.assigned_to,
      priority: t.priority,
      status: t.status,
      category: 'GENERAL',
      slaDeadline: t.sla_due_at || t.created_at,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    }));
  },

  // Activities
  async getActivities(orgId: string): Promise<Activity[]> {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];

    return data.map((a: any) => ({
      id: a.id,
      organizationId: a.organization_id,
      userId: a.user_id,
      targetResourceType: (a.target_resource_type || 'Lead') as
        'Lead' | 'Contact' | 'Company' | 'Deal' | 'Ticket',
      targetResourceId: a.target_resource_id,
      type: (a.type || 'NOTE') as 'CALL' | 'MEETING' | 'NOTE' | 'TASK' | 'STATUS_CHANGE',
      summary: a.summary,
      details: a.details ? { text: a.details } : undefined,
      createdAt: a.created_at,
      updatedAt: a.created_at,
    }));
  },

  // Documents
  async getDocuments(orgId: string): Promise<CRMDocument[]> {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((d: any) => ({
      id: d.id,
      organizationId: d.organization_id,
      ownerId: d.owner_id,
      uploadedBy: d.owner_id,
      originalFilename: d.filename,
      storageKey: d.storage_path,
      mimeType: d.mime_type,
      size: Number(d.size_bytes) || 0,
      checksum: 'sha256-verified',
      status: 'AVAILABLE' as const,
      resourceType: (d.target_resource_type?.toUpperCase() || 'GENERAL') as any,
      resourceId: d.target_resource_id,
      visibility: (d.is_restricted ? 'PRIVATE' : 'TENANT') as any,
      isRestricted: d.is_restricted,
      sharedWith: [],
      isArchived: false,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },
};
