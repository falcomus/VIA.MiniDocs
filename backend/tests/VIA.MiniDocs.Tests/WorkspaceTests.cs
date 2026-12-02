using VIA.MiniDocs.Domain;
using Xunit;

namespace VIA.MiniDocs.Tests;

public class WorkspaceTests
{
  [Fact]
  public void NewWorkspaceStartsPendingWithVersionOne()
  {
    var id = Guid.NewGuid();
    var owner = Guid.NewGuid();
    var workspace = new Workspace(id, owner);
    Assert.Equal(id, workspace.Id);
    Assert.Equal(owner, workspace.OwnerUserId);
    Assert.Equal(WorkspaceStatus.Pending, workspace.Status);
    Assert.Equal(1, workspace.Version);
  }

  [Fact]
  public void EmptyIdentifiersAreRejected()
  {
    Assert.Equal("id", Assert.Throws<ArgumentException>(() => new Workspace(Guid.Empty, Guid.NewGuid())).ParamName);
    Assert.Equal("ownerUserId", Assert.Throws<ArgumentException>(() => new Workspace(Guid.NewGuid(), Guid.Empty)).ParamName);
  }
}
