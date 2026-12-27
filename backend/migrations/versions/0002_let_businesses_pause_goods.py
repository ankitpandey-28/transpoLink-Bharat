"""Let businesses pause goods"""
from alembic import op
revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint(op.f('ck_goods_status'), 'goods', type_='check')
    op.create_check_constraint(op.f('ck_goods_status'), 'goods',
                               "status IN ('posted', 'paused', 'assigned', 'delivered', 'cancelled')")


def downgrade() -> None:
    op.execute("UPDATE goods SET status = 'posted' WHERE status = 'paused'")
    op.drop_constraint(op.f('ck_goods_status'), 'goods', type_='check')
    op.create_check_constraint(op.f('ck_goods_status'), 'goods',
                               "status IN ('posted', 'assigned', 'delivered', 'cancelled')")
