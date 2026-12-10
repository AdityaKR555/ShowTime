import { useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import useDebounce from "@/hooks/useDebounce";
import useFetch from "@/hooks/useFetch";
import { getAdminOrganizations, setOrganizationActive } from "@/services/adminService";
import { getErrorMessage } from "@/services/api";
import { formatDate } from "@/utils/format";

export default function AdminOrganizationsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const debounced = useDebounce(search, 400);

  const { data, loading, error, reload } = useFetch(
    () => getAdminOrganizations({ page, limit: 15, ...(debounced.trim() ? { search: debounced.trim() } : {}) }),
    [page, debounced]
  );
  const organizations = data?.organizations || [];

  const confirm = async () => {
    setSaving(true);
    try {
      const result = await setOrganizationActive(target.id, !target.isActive);
      toast.success(result.message);
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update the organization."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Organizations" description="Deactivated organizations cannot log in or manage events." />
      <Card className="gap-0 p-0">
        <div className="p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by name or email" className="pl-9" aria-label="Search organizations" />
          </div>
        </div>
        <div className="border-t">
          {loading && <div className="grid gap-2 p-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}</div>}
          {!loading && error && <div className="p-4"><ErrorState message={error} onRetry={reload} /></div>}
          {!loading && !error && organizations.length === 0 && <div className="p-4"><EmptyState title="No organizations found" description="Try a different search." /></div>}
          {!loading && !error && organizations.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Organization</TableHead>
                  <TableHead className="hidden md:table-cell">Joined</TableHead>
                  <TableHead>Events</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {organizations.map((org) => (
                  <TableRow key={org.id} data-testid="org-row">
                    <TableCell>
                      <p className="font-medium">{org.name}</p>
                      <p className="text-xs text-muted-foreground">{org.email}</p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{formatDate(org.createdAt)}</TableCell>
                    <TableCell>{org.eventsCount}</TableCell>
                    <TableCell>
                      <Badge variant={org.isActive ? "success" : "destructive"}>{org.isActive ? "Active" : "Deactivated"}</Badge>
                      {!org.emailVerified && <Badge variant="warning" className="ml-1.5">Unverified</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setTarget(org)}>
                        {org.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        {!loading && !error && organizations.length > 0 && <Pagination pagination={data.pagination} onPage={setPage} noun="organizations" />}
      </Card>

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title={target?.isActive ? `Deactivate ${target?.name}?` : `Activate ${target?.name}?`}
        description={target?.isActive ? "They will be signed out and will not be able to log in until you activate the account again." : "They will be able to log in again."}
        confirmLabel={target?.isActive ? "Deactivate" : "Activate"}
        destructive={target?.isActive}
        loading={saving}
        onConfirm={confirm}
      />
    </>
  );
}
