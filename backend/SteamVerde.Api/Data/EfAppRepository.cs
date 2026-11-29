using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace SteamVerde.Api.Data;

public sealed class EfAppRepository(AppDbContext db) : IAppRepository
{
    public IQueryable<TEntity> Query<TEntity>() where TEntity : class => db.Set<TEntity>();
    public void Add<TEntity>(TEntity entity) where TEntity : class => db.Set<TEntity>().Add(entity);
    public void Remove<TEntity>(TEntity entity) where TEntity : class => db.Set<TEntity>().Remove(entity);
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => db.SaveChangesAsync(cancellationToken);
    public Task<IDbContextTransaction> BeginTransactionAsync(IsolationLevel isolationLevel, CancellationToken cancellationToken = default) =>
        db.Database.BeginTransactionAsync(isolationLevel, cancellationToken);
}
